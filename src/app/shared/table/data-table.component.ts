import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent, IconName } from '../icon/icon.component';
import { CellContext, CellDirective } from './cell.directive';
import { TableState } from './table-state';
import { TableColumn } from './table.models';
import { AuthService } from '../../core/auth/auth.service';

/**
 * The shared list card: title + search, filters + "Add" button, the table, and the pages at the bottom.
 * Each column's content comes from an <ng-template appCell="key">; filters go in with the attribute tableFilters.
 */
@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, RouterLink, IconComponent],
  templateUrl: './data-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
})
export class DataTableComponent<T extends { id: number }> {
  readonly state = input.required<TableState<T>>();
  readonly columns = input.required<TableColumn[]>();
  readonly title = input.required<string>();
  readonly description = input('');
  readonly searchPlaceholder = input('Search…');
  readonly noun = input('items');
  /** the word for one row: "1 product", not "1 products" */
  readonly nounOne = input('');
  readonly emptyIcon = input<IconName>('products');
  readonly emptyText = input('');
  readonly addLink = input('');
  readonly addLabel = input('');
  // the read-only demo account sees no "Add" button
  private readonly readOnly = inject(AuthService).readOnly;
  protected readonly canAdd = computed(() => !!this.addLink() && !this.readOnly());

  protected readonly sizes = [10, 20, 50];
  private readonly cells = contentChildren(CellDirective<T>);

  protected readonly shown = computed(() => this.columns().filter((c) => !c.hidden));
  protected readonly templates = computed(() => {
    const map = new Map<string, TemplateRef<CellContext<T>>>();
    for (const cell of this.cells()) {
      map.set(cell.key(), cell.template);
    }
    return map;
  });
  protected readonly countNoun = computed(() =>
    this.state().total() === 1 && this.nounOne() ? this.nounOne() : this.noun(),
  );

  protected sortIcon(key: string): IconName {
    const sort = this.state().sort();
    return sort?.key !== key ? 'arrows-up-down' : sort.dir === 'asc' ? 'arrow-up' : 'arrow-down';
  }

  protected ariaSort(column: TableColumn): string | null {
    if (!column.sortable) {
      return null;
    }
    const sort = this.state().sort();
    return sort?.key !== column.key ? 'none' : sort.dir === 'asc' ? 'ascending' : 'descending';
  }
}
