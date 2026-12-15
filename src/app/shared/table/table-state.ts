import { Signal, WritableSignal, computed, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
  tap,
} from 'rxjs';
import { errorMessage } from '../../core/auth/api-error';
import { Page, PageQuery, SortState } from './table.models';

/**
 * Everything the shared table needs: the rows of the current page, paging, sorting, search,
 * and "delete with a confirm". Two kinds:
 *  - ServerTableState: the backend pages, sorts and filters (lists that grow: products, users…)
 *  - ClientTableState: loads the whole list once and pages it in the browser (units, tags…)
 */
export abstract class TableState<T extends { id: number }> {
  readonly page = signal(0);
  readonly size = signal(10);
  readonly sort = signal<SortState | null>(null);
  /** what is typed in the search box */
  readonly query = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  /** a delete or an action the backend refused: shown above the table, the table stays */
  readonly actionError = signal<string | null>(null);
  /** the row waiting for "Are you sure?" */
  readonly pending = signal<T | null>(null);
  readonly busy = signal(false);
  /** +1 after each change made from the table: pages reload their stat cards on it */
  readonly changes = signal(0);

  abstract readonly rows: Signal<T[]>;
  abstract readonly total: Signal<number>;
  /** a search or a filter hides rows: "Nothing matches" instead of "No … yet" */
  abstract readonly narrowed: Signal<boolean>;
  abstract reload(): void;
  abstract search(text: string): void;

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  readonly from = computed(() => (this.total() ? this.page() * this.size() + 1 : 0));
  readonly to = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(page, 0), this.pageCount() - 1));
  }

  setSize(size: number): void {
    this.size.set(size);
    this.page.set(0);
  }

  /** a click on a column title: A→Z, then Z→A, then back to the default order */
  toggleSort(key: string): void {
    const current = this.sort();
    if (!current || current.key !== key) {
      this.sort.set({ key, dir: 'asc' });
    } else if (current.dir === 'asc') {
      this.sort.set({ key, dir: 'desc' });
    } else {
      this.sort.set(null);
    }
    this.page.set(0);
  }

  ask(row: T): void {
    this.notice.set(null);
    this.actionError.set(null);
    this.pending.set(row);
  }

  cancel(): void {
    if (!this.busy()) {
      this.pending.set(null);
    }
  }

  /** runs the action on the row waiting in the dialog, then reloads */
  confirm(action: (row: T) => Observable<unknown>, done: (row: T) => string): void {
    const row = this.pending();
    if (!row || this.busy()) {
      return;
    }
    this.busy.set(true);
    action(row).subscribe({
      next: () => {
        this.busy.set(false);
        this.pending.set(null);
        this.changed(done(row));
      },
      error: (err) => {
        this.busy.set(false);
        this.pending.set(null);
        this.actionError.set(actionMessage(err));
      },
    });
  }

  /** an action without a confirm (approve a review…) */
  run(action: Observable<unknown>, done: string): void {
    this.notice.set(null);
    this.actionError.set(null);
    action.subscribe({
      next: () => this.changed(done),
      error: (err) => this.actionError.set(actionMessage(err)),
    });
  }

  private changed(message: string): void {
    this.notice.set(message);
    this.changes.update((n) => n + 1);
    this.reload();
  }
}

export interface ServerTableOptions<F> {
  filters: F;
  size?: number;
  /** filters that are tabs (reviews: to check / approved): an empty tab is "No … yet", not "Nothing matches" */
  tabs?: readonly (keyof F)[];
}

/** Asks the backend for one page at a time; any change (page, sort, filter, search) asks again. */
export class ServerTableState<
  T extends { id: number },
  F extends object = Record<string, never>,
> extends TableState<T> {
  readonly filters: WritableSignal<F>;
  private readonly initial: F;
  private readonly tabs: readonly (keyof F)[];
  private readonly result = signal<Page<T> | null>(null);
  private readonly searchText = signal('');
  private readonly version = signal(0);
  private readonly typed = new Subject<string>();

  readonly rows = computed(() => this.result()?.items ?? []);
  readonly total = computed(() => this.result()?.totalItems ?? 0);
  readonly narrowed = computed(() => {
    const filters = this.filters();
    const keys = Object.keys(this.initial) as (keyof F)[];
    return (
      this.searchText() !== '' ||
      keys.some((key) => !this.tabs.includes(key) && filters[key] !== this.initial[key])
    );
  });

  /** create it in a field of a component: it stops when the component is destroyed */
  constructor(load: (query: PageQuery & F) => Observable<Page<T>>, options: ServerTableOptions<F>) {
    super();
    this.initial = options.filters;
    this.filters = signal(options.filters);
    this.tabs = options.tabs ?? [];
    this.size.set(options.size ?? 10);

    // wait until the typing stops before asking the backend
    this.typed
      .pipe(
        debounceTime(300),
        map((text) => text.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((text) => {
        this.page.set(0);
        this.searchText.set(text);
      });

    const query = computed<PageQuery & F>(() => {
      this.version();
      const sort = this.sort();
      return {
        ...this.filters(),
        page: this.page(),
        size: this.size(),
        sort: sort ? `${sort.key},${sort.dir}` : null,
        search: this.searchText(),
      };
    });

    toObservable(query)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        // switchMap: a new query cancels the one still running
        switchMap((q) =>
          load(q).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        // the last row of the last page was deleted: go to the page before
        if (!page.items.length && page.page > 0 && page.totalItems > 0) {
          this.page.set(page.totalPages - 1);
          return;
        }
        this.result.set(page);
        this.loading.set(false);
      });
  }

  search(text: string): void {
    this.query.set(text);
    this.typed.next(text);
  }

  setFilter<K extends keyof F>(key: K, value: F[K]): void {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
    this.page.set(0);
  }

  reload(): void {
    this.version.update((v) => v + 1);
  }
}

export interface ClientTableOptions<T> {
  /** the text the search box looks in */
  text: (row: T) => string;
  /** column key -> the value to sort that column by */
  sortBy?: Partial<Record<string, (row: T) => string | number>>;
  size?: number;
}

/** Loads the whole list once; search, filter, sort and pages happen in the browser. */
export class ClientTableState<T extends { id: number }> extends TableState<T> {
  readonly items = signal<T[]>([]);
  /** an extra filter set by the page (visible only…); null = all */
  readonly filter = signal<((row: T) => boolean) | null>(null);

  readonly matched = computed(() => {
    const q = normalize(this.query());
    const keep = this.filter();
    return this.items().filter(
      (row) => (!keep || keep(row)) && (!q || normalize(this.options.text(row)).includes(q)),
    );
  });

  private readonly sorted = computed(() => {
    const sort = this.sort();
    const value = sort ? this.options.sortBy?.[sort.key] : undefined;
    if (!sort || !value) {
      return this.matched();
    }
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...this.matched()].sort((a, b) => sign * compare(value(a), value(b)));
  });

  readonly rows = computed(() =>
    this.sorted().slice(this.page() * this.size(), (this.page() + 1) * this.size()),
  );
  readonly total = computed(() => this.matched().length);
  readonly narrowed = computed(() => normalize(this.query()) !== '' || this.filter() !== null);

  constructor(
    private readonly load: () => Observable<T[]>,
    private readonly options: ClientTableOptions<T>,
  ) {
    super();
    this.size.set(options.size ?? 10);
    this.reload();
  }

  search(text: string): void {
    this.query.set(text);
    this.page.set(0);
  }

  setFilter(filter: ((row: T) => boolean) | null): void {
    this.filter.set(filter);
    this.page.set(0);
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.load().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
        if (this.page() > this.pageCount() - 1) {
          this.page.set(this.pageCount() - 1);
        }
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}

/** the backend's message, said simply when a row is still used by another table */
function actionMessage(err: unknown): string {
  const message = errorMessage(err);
  return message === 'Operation violates a database constraint'
    ? 'It is still used somewhere (a product, an order…), so it cannot be deleted.'
    : message;
}

/** "Vêtements" -> "vetements": search ignores case and accents */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function compare(a: string | number, b: string | number): number {
  return typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true });
}
