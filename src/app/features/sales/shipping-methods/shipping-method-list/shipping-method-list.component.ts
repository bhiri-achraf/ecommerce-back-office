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
import { formatTnd } from '../../../../shared/utils/money';
import { SalesApi, ShippingMethod } from '../../data/sales.api';

@Component({
  selector: 'app-shipping-method-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './shipping-method-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class ShippingMethodListComponent {
  private readonly api = inject(SalesApi);

  protected readonly table = new ClientTableState<ShippingMethod>(
    () => this.api.shippingMethods(),
    {
      text: (m) => m.label,
      sortBy: { label: (m) => m.label, price: (m) => m.price },
    },
  );

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const ready = !(this.table.loading() && !all.length);
    const count = (keep: (m: ShippingMethod) => boolean) =>
      ready ? all.filter(keep).length : null;
    return [
      {
        label: 'Methods',
        value: ready ? all.length : null,
        icon: 'truck',
        tone: 'violet',
        hint: 'Delivery choices',
      },
      {
        label: 'Active',
        value: count((m) => m.active),
        icon: 'check',
        tone: 'green',
        hint: 'Offered at checkout',
      },
      {
        label: 'Free above a total',
        value: count((m) => m.freeAbove !== null),
        icon: 'ticket',
        tone: 'blue',
        hint: 'Free for big carts',
      },
    ];
  });

  protected readonly columns: TableColumn[] = [
    { key: 'label', label: 'Name', sortable: true },
    { key: 'price', label: 'Price', sortable: true },
    { key: 'freeAbove', label: 'Free above' },
    { key: 'active', label: 'Status' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  protected setActive(value: string): void {
    this.table.setFilter(value ? (m) => m.active === (value === 'true') : null);
  }

  protected money(millimes: number | null): string {
    return millimes === null ? '—' : millimes === 0 ? 'Free' : formatTnd(millimes);
  }

  protected remove(): void {
    this.table.confirm(
      (m) => this.api.deleteShippingMethod(m.id),
      (m) => `Shipping method “${m.label}” deleted.`,
    );
  }
}
