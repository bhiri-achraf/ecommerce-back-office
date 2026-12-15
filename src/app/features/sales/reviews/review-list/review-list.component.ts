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
import { Review, ReviewFilters, SalesApi } from '../../data/sales.api';

@Component({
  selector: 'app-review-list',
  imports: [
    DatePipe,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './review-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class ReviewListComponent {
  private readonly api = inject(SalesApi);

  // "approved" is a tab: an empty tab says "You are all caught up", not "Nothing matches"
  protected readonly table = new ServerTableState<Review, ReviewFilters>(
    (query) => this.api.reviews(query),
    { filters: { approved: false, rating: null }, tabs: ['approved'] },
  );

  private readonly stats = statsFor(this.table, () => this.api.reviewStats());
  protected readonly cards = computed<StatCard[]>(() => {
    const s = this.stats();
    const average = s
      ? s.averageRating === null
        ? '—'
        : s.averageRating.toFixed(1) + ' / 5'
      : null;
    return [
      {
        label: 'To check',
        value: s?.pending,
        icon: 'clock',
        tone: 'amber',
        hint: 'Waiting for your approval',
      },
      {
        label: 'Approved',
        value: s?.approved,
        icon: 'check',
        tone: 'green',
        hint: 'Shown on the shop',
      },
      {
        label: 'Average rating',
        value: average,
        icon: 'star',
        tone: 'violet',
        hint: 'Of the approved reviews',
      },
      {
        label: 'Verified buyers',
        value: s?.verified,
        icon: 'badge-check',
        tone: 'blue',
        hint: 'Bought the product',
      },
    ];
  });

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'review', label: 'Review' },
    { key: 'rating', label: 'Rating', sortable: true },
    { key: 'product', label: 'Product', class: 'max-md:hidden' },
    { key: 'customer', label: 'Customer' },
    { key: 'createdAt', label: 'Date', sortable: true, class: 'max-lg:hidden' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ]);

  protected readonly stars = [1, 2, 3, 4, 5];

  protected showApproved(approved: boolean): void {
    this.table.notice.set(null);
    this.table.setFilter('approved', approved);
  }

  protected setRating(value: string): void {
    this.table.setFilter('rating', value ? Number(value) : null);
  }

  protected approve(r: Review): void {
    this.table.run(this.api.approveReview(r.id), `The review by ${r.username} is now on the shop.`);
  }

  protected remove(): void {
    this.table.confirm(
      (r) => this.api.deleteReview(r.id),
      (r) => `The review by ${r.username} is deleted.`,
    );
  }
}
