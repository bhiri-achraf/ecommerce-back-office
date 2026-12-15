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
import { ContentApi, Media, MediaFilters } from '../../data/content.api';

@Component({
  selector: 'app-media-list',
  imports: [
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './media-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class MediaListComponent {
  private readonly api = inject(ContentApi);

  protected readonly table = new ServerTableState<Media, MediaFilters>(
    (query) => this.api.media(query),
    { filters: { kind: null } },
  );

  private readonly stats = statsFor(this.table, () => this.api.mediaStats());
  protected readonly cards = computed<StatCard[]>(() => {
    const s = this.stats();
    return [
      { label: 'Files', value: s?.total, icon: 'folder', tone: 'violet', hint: 'Images and PDFs' },
      {
        label: 'Images',
        value: s?.images,
        icon: 'image',
        tone: 'blue',
        hint: s ? `${s.productImages} on products` : '',
      },
      { label: 'PDFs', value: s?.pdfs, icon: 'file', tone: 'amber', hint: 'Guides, sheets…' },
    ];
  });

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'file', label: 'File' },
    { key: 'owner', label: 'Belongs to', class: 'max-md:hidden' },
    { key: 'kind', label: 'Type', sortable: true, hidden: this.table.filters().kind !== null },
    { key: 'position', label: 'Position', sortable: true },
    { key: 'actions', label: 'Actions', align: 'end' },
  ]);

  protected setKind(value: string): void {
    this.table.setFilter('kind', value ? (value as Media['kind']) : null);
  }

  /** a media belongs to a product, a category or an attribute value */
  protected owner(m: Media): string {
    const kind = m.productId !== null ? 'Product' : m.categoryId !== null ? 'Category' : 'Value';
    return `${kind} · ${m.ownerLabel ?? '—'}`;
  }

  protected remove(): void {
    this.table.confirm(
      (m) => this.api.deleteMedia(m.id),
      () => 'File deleted.',
    );
  }
}
