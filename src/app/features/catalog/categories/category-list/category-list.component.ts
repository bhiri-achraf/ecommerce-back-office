import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { map } from 'rxjs';
import { DataTableComponent } from '../../../../shared/table/data-table.component';
import { CellDirective } from '../../../../shared/table/cell.directive';
import { RowMenuComponent } from '../../../../shared/table/row-menu.component';
import { StatCardsComponent } from '../../../../shared/table/stat-cards.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { ClientTableState } from '../../../../shared/table/table-state';
import { StatCard, TableColumn } from '../../../../shared/table/table.models';
import { CatalogApi } from '../../data/catalog.api';
import { Category } from '../../data/catalog.models';

/** a category with its place in the tree */
type CategoryRow = Category & { depth: number; parentLabel: string | null };

@Component({
  selector: 'app-category-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './category-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class CategoryListComponent {
  private readonly api = inject(CatalogApi);

  // few rows and a tree: load them all, page in the browser
  protected readonly table = new ClientTableState<CategoryRow>(
    () => this.api.categories().pipe(map(treeRows)),
    {
      text: (c) => c.label + ' ' + c.slug,
      sortBy: { label: (c) => c.label, position: (c) => c.position },
    },
  );

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const loading = this.table.loading() && !all.length;
    const count = (keep: (c: CategoryRow) => boolean) => (loading ? null : all.filter(keep).length);
    return [
      {
        label: 'Categories',
        value: loading ? null : all.length,
        icon: 'folder',
        tone: 'violet',
        hint: 'In the shop menu',
      },
      {
        label: 'Top level',
        value: count((c) => c.parentId === null),
        icon: 'layers',
        tone: 'blue',
        hint: 'The first level of the menu',
      },
      {
        label: 'Visible',
        value: count((c) => c.visible),
        icon: 'eye',
        tone: 'green',
        hint: 'Customers see them',
      },
      {
        label: 'Hidden',
        value: count((c) => !c.visible),
        icon: 'eye-off',
        tone: 'pink',
        hint: 'Kept, but not shown',
      },
    ];
  });

  // the tree order only makes sense when nothing is sorted
  protected readonly indent = computed(() => this.table.sort() === null);

  protected readonly columns: TableColumn[] = [
    { key: 'label', label: 'Name', sortable: true },
    { key: 'slug', label: 'Slug', class: 'max-md:hidden' },
    { key: 'parent', label: 'Parent', class: 'max-lg:hidden' },
    { key: 'position', label: 'Position', sortable: true },
    { key: 'visible', label: 'Visibility' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  /** '' = all, 'visible', 'hidden', 'top' */
  protected show(value: string): void {
    const filters: Record<string, (c: CategoryRow) => boolean> = {
      visible: (c) => c.visible,
      hidden: (c) => !c.visible,
      top: (c) => c.parentId === null,
    };
    this.table.setFilter(filters[value] ?? null);
  }

  protected remove(): void {
    this.table.confirm(
      (c) => this.api.deleteCategory(c.id),
      (c) => `Category “${c.label}” deleted.`,
    );
  }
}

/** parents first, each followed by its children, with their depth */
function treeRows(categories: Category[]): CategoryRow[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const children = new Map<number | null, Category[]>();
  for (const c of categories) {
    children.set(c.parentId, [...(children.get(c.parentId) ?? []), c]);
  }
  const rows: CategoryRow[] = [];
  const walk = (parentId: number | null, depth: number) => {
    for (const c of (children.get(parentId) ?? []).sort((a, b) => a.position - b.position)) {
      rows.push({
        ...c,
        depth,
        parentLabel: c.parentId === null ? null : (byId.get(c.parentId)?.label ?? null),
      });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}
