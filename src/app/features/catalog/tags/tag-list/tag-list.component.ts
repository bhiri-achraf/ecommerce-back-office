import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DataTableComponent } from '../../../../shared/table/data-table.component';
import { CellDirective } from '../../../../shared/table/cell.directive';
import { RowMenuComponent } from '../../../../shared/table/row-menu.component';
import { StatCardsComponent } from '../../../../shared/table/stat-cards.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { ClientTableState } from '../../../../shared/table/table-state';
import { StatCard, TableColumn } from '../../../../shared/table/table.models';
import { CatalogApi } from '../../data/catalog.api';
import { Tag } from '../../data/catalog.models';

@Component({
  selector: 'app-tag-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './tag-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class TagListComponent {
  private readonly api = inject(CatalogApi);

  protected readonly table = new ClientTableState<Tag>(() => this.api.tags(), {
    text: (t) => t.label + ' ' + t.slug,
    sortBy: { label: (t) => t.label },
  });

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const ready = !(this.table.loading() && !all.length);
    return [
      {
        label: 'Tags',
        value: ready ? all.length : null,
        icon: 'tag',
        tone: 'violet',
        hint: 'Customers can filter by them',
      },
    ];
  });

  protected readonly columns: TableColumn[] = [
    { key: 'label', label: 'Tag', sortable: true },
    { key: 'slug', label: 'Slug' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  protected remove(): void {
    this.table.confirm(
      (t) => this.api.deleteTag(t.id),
      (t) => `Tag “${t.label}” deleted.`,
    );
  }
}
