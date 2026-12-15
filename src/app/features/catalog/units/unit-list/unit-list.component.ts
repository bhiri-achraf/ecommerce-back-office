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
import { Unit } from '../../data/catalog.models';

@Component({
  selector: 'app-unit-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './unit-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class UnitListComponent {
  private readonly api = inject(CatalogApi);

  protected readonly table = new ClientTableState<Unit>(() => this.api.units(), {
    text: (u) => u.label + ' ' + u.code,
    sortBy: {
      label: (u) => u.label,
      code: (u) => u.code,
      minimalQuantity: (u) => u.minimalQuantity ?? 0,
    },
  });

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const ready = !(this.table.loading() && !all.length);
    return [
      {
        label: 'Units',
        value: ready ? all.length : null,
        icon: 'layers',
        tone: 'violet',
        hint: 'Piece, kilogram, metre…',
      },
      {
        label: 'With a minimum',
        value: ready ? all.filter((u) => (u.minimalQuantity ?? 0) > 1).length : null,
        icon: 'alert',
        tone: 'amber',
        hint: 'Sold from more than 1',
      },
    ];
  });

  protected readonly columns: TableColumn[] = [
    { key: 'label', label: 'Name', sortable: true },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'minimalQuantity', label: 'Minimal quantity', sortable: true },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  protected remove(): void {
    this.table.confirm(
      (u) => this.api.deleteUnit(u.id),
      (u) => `Unit “${u.label}” deleted.`,
    );
  }
}
