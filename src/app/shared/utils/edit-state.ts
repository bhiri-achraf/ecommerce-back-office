import { computed, Signal, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, filter, map, merge, Observable, Subject, switchMap, tap } from 'rxjs';
import { errorMessage } from '../../core/auth/api-error';

/**
 * One form for "Add" and "Edit".
 * The route "units/:id/edit" gives the id to the component's `id` input
 * (withComponentInputBinding in app.config); "units/new" gives none.
 *
 * Create it in a field (it needs the injection context):
 *   readonly id = input<string>();
 *   protected readonly edit = new EditState(this.id, (id) => this.api.unit(id), (unit) => this.form.reset(unit));
 */
export class EditState<T> {
  /** the id being edited, or null when adding */
  readonly id: Signal<number | null>;
  readonly isEdit: Signal<boolean>;
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  /** the saved version: what the form was filled with */
  readonly item = signal<T | null>(null);
  /** show the form: adding, or editing and the item is here */
  readonly ready: Signal<boolean>;
  private readonly reload$ = new Subject<void>();

  constructor(
    routeId: Signal<string | undefined>,
    load: (id: number) => Observable<T>,
    fill: (item: T) => void,
  ) {
    this.id = computed(() => {
      const value = routeId();
      return value ? Number(value) : null;
    });
    this.isEdit = computed(() => this.id() !== null);
    this.ready = computed(() => !this.isEdit() || this.item() !== null);

    merge(toObservable(this.id), this.reload$.pipe(map(() => this.id())))
      .pipe(
        filter((id) => id !== null),
        tap(() => {
          this.loading.set(true);
          this.loadError.set(null);
        }),
        switchMap((id) =>
          load(id).pipe(
            catchError((err: unknown) => {
              this.loading.set(false);
              this.loadError.set(errorMessage(err));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((item) => {
        fill(item);
        this.item.set(item);
        this.loading.set(false);
      });
  }

  /** read it again from the backend (after a save that changed several things) */
  reload(): void {
    this.reload$.next();
  }
}
