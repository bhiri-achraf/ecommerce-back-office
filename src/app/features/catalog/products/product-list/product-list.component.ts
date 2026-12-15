import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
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
import { CatalogApi, categoryOptions } from '../../data/catalog.api';
import {
  ProductFilters,
  ProductListItem,
  ProductStatus,
  StockLevel,
} from '../../data/catalog.models';

@Component({
  selector: 'app-product-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './product-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class ProductListComponent {
  private readonly api = inject(CatalogApi);

  // the backend pages, sorts and filters: only 10 rows travel at a time
  protected readonly table = new ServerTableState<ProductListItem, ProductFilters>(
    (query) => this.api.products(query),
    { filters: { status: null, categoryId: null, stock: null } },
  );

  private readonly stats = statsFor(this.table, () => this.api.productStats());
  protected readonly cards = computed<StatCard[]>(() => {
    const s = this.stats();
    return [
      {
        label: 'Products',
        value: s?.total,
        icon: 'products',
        tone: 'violet',
        hint: s ? `${s.archived} archived` : '',
      },
      {
        label: 'Active',
        value: s?.active,
        icon: 'eye',
        tone: 'green',
        hint: 'Customers can buy them',
      },
      { label: 'Drafts', value: s?.draft, icon: 'file', tone: 'blue', hint: 'Not in the shop yet' },
      {
        label: 'Out of stock',
        value: s?.activeOutOfStock,
        icon: 'alert',
        tone: 'pink',
        hint: 'Active, but nothing left to sell',
      },
    ];
  });

  protected readonly categories = toSignal(this.api.categories().pipe(map(categoryOptions)), {
    initialValue: [],
  });

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'label', label: 'Product', sortable: true },
    { key: 'category', label: 'Category', sortable: true, class: 'max-md:hidden' },
    { key: 'stock', label: 'Stock' },
    { key: 'sku', label: 'SKU', class: 'max-lg:hidden' },
    { key: 'price', label: 'Price' },
    { key: 'tags', label: 'Tags', class: 'max-xl:hidden' },
    // filtered on one status: every row would say the same
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      hidden: this.table.filters().status !== null,
    },
    { key: 'actions', label: 'Actions', align: 'end' },
  ]);

  protected readonly statuses: { value: ProductStatus; label: string }[] = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ARCHIVED', label: 'Archived' },
  ];
  protected readonly stockLevels: { value: StockLevel; label: string; dot: string }[] = [
    { value: 'IN_STOCK', label: 'In stock', dot: 'bg-emerald-500' },
    { value: 'LOW_STOCK', label: 'Low stock', dot: 'bg-amber-500' },
    { value: 'OUT_OF_STOCK', label: 'Out of stock', dot: 'bg-red-500' },
  ];

  protected setStatus(value: string): void {
    this.table.setFilter('status', value ? (value as ProductStatus) : null);
  }

  protected setCategory(value: string): void {
    this.table.setFilter('categoryId', value ? Number(value) : null);
  }

  protected setStock(value: string): void {
    this.table.setFilter('stock', value ? (value as StockLevel) : null);
  }

  protected stockOf(product: ProductListItem): { label: string; dot: string } {
    return this.stockLevels.find((s) => s.value === product.stockLevel) ?? this.stockLevels[2];
  }

  /** one price, or "from – to" when the variants cost different prices */
  protected price(product: ProductListItem): string {
    const { minPriceTtc: min, maxPriceTtc: max } = product;
    if (min === null || max === null) {
      return '—';
    }
    return min === max ? formatTnd(min) : `${formatTnd(min)} – ${formatTnd(max)}`;
  }

  protected archive(): void {
    this.table.confirm(
      (p) => this.api.archiveProduct(p.id),
      (p) => `“${p.label}” is archived. It is hidden from the shop.`,
    );
  }
}
