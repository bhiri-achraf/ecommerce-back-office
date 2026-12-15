import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DataTableComponent } from '../../../../shared/table/data-table.component';
import { CellDirective } from '../../../../shared/table/cell.directive';
import { RowMenuComponent } from '../../../../shared/table/row-menu.component';
import { StatCardsComponent } from '../../../../shared/table/stat-cards.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { ServerTableState } from '../../../../shared/table/table-state';
import { statsFor } from '../../../../shared/table/stats';
import { StatCard, TableColumn } from '../../../../shared/table/table.models';
import { formatTnd } from '../../../../shared/utils/money';
import { Coupon, CouponFilters, CouponState, SalesApi } from '../../data/sales.api';

@Component({
  selector: 'app-coupon-list',
  imports: [
    RouterLink,
    DatePipe,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './coupon-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class CouponListComponent {
  private readonly api = inject(SalesApi);

  protected readonly table = new ServerTableState<Coupon, CouponFilters>(
    (query) => this.api.coupons(query),
    { filters: { state: null } },
  );

  private readonly stats = statsFor(this.table, () => this.api.couponStats());
  protected readonly cards = computed<StatCard[]>(() => {
    const s = this.stats();
    return [
      {
        label: 'Coupons',
        value: s?.total,
        icon: 'ticket',
        tone: 'violet',
        hint: 'Every code ever made',
      },
      {
        label: 'Live now',
        value: s?.live,
        icon: 'check',
        tone: 'green',
        hint: 'Work at checkout today',
      },
      {
        label: 'Scheduled',
        value: s?.scheduled,
        icon: 'clock',
        tone: 'blue',
        hint: 'Start on a later date',
      },
      { label: 'Ended', value: s?.ended, icon: 'x', tone: 'pink', hint: 'Expired or turned off' },
    ];
  });

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'code', label: 'Code', sortable: true },
    { key: 'discount', label: 'Discount' },
    { key: 'minSubtotal', label: 'Minimum cart', class: 'max-md:hidden' },
    { key: 'limits', label: 'Limits', class: 'max-lg:hidden' },
    { key: 'endsAt', label: 'Period', sortable: true, class: 'max-lg:hidden' },
    { key: 'state', label: 'Status', hidden: this.table.filters().state !== null },
    { key: 'actions', label: 'Actions', align: 'end' },
  ]);

  protected readonly states: { value: CouponState; label: string; badge: string }[] = [
    { value: 'LIVE', label: 'Live', badge: 'badge-green' },
    { value: 'SCHEDULED', label: 'Scheduled', badge: 'badge-brand' },
    { value: 'EXPIRED', label: 'Expired', badge: 'badge-amber' },
    { value: 'OFF', label: 'Off', badge: 'badge-stone' },
  ];

  protected setState(value: string): void {
    this.table.setFilter('state', value ? (value as CouponState) : null);
  }

  protected stateOf(coupon: Coupon): { label: string; badge: string } {
    return this.states.find((s) => s.value === coupon.state) ?? this.states[3];
  }

  /** 1000 -> "10 %" ; a fixed amount in millimes -> "5.000 TND" */
  protected discount(c: Coupon): string {
    return c.kind === 'PERCENT' ? `${c.value / 100} %` : formatTnd(c.value);
  }

  protected money(millimes: number | null): string {
    return millimes ? formatTnd(millimes) : '—';
  }

  protected deactivate(): void {
    this.table.confirm(
      (c) => this.api.deactivateCoupon(c.id),
      (c) => `Coupon ${c.code} is turned off.`,
    );
  }
}
