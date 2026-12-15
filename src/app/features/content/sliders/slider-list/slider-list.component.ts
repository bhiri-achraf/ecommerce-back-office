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
import { ContentApi, Slider } from '../../data/content.api';

@Component({
  selector: 'app-slider-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './slider-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class SliderListComponent {
  private readonly api = inject(ContentApi);

  protected readonly table = new ClientTableState<Slider>(
    () =>
      this.api.sliders().pipe(map((s) => s.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)))),
    {
      text: (s) => [s.title ?? '', s.description ?? '', s.linkUrl ?? ''].join(' '),
      sortBy: { title: (s) => s.title ?? '', position: (s) => s.position ?? 0 },
    },
  );

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const ready = !(this.table.loading() && !all.length);
    return [
      {
        label: 'Slides',
        value: ready ? all.length : null,
        icon: 'image',
        tone: 'violet',
        hint: 'At the top of the home page',
      },
      {
        label: 'Visible',
        value: ready ? all.filter((s) => s.visible).length : null,
        icon: 'eye',
        tone: 'green',
        hint: 'Customers see them',
      },
      {
        label: 'Hidden',
        value: ready ? all.filter((s) => !s.visible).length : null,
        icon: 'eye-off',
        tone: 'pink',
        hint: 'Kept for later',
      },
    ];
  });

  protected readonly columns: TableColumn[] = [
    { key: 'title', label: 'Slide', sortable: true },
    { key: 'link', label: 'Link', class: 'max-md:hidden' },
    { key: 'position', label: 'Position', sortable: true },
    { key: 'visible', label: 'Visibility' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  protected setVisible(value: string): void {
    this.table.setFilter(value ? (s) => s.visible === (value === 'true') : null);
  }

  protected remove(): void {
    this.table.confirm(
      (s) => this.api.deleteSlider(s.id),
      () => 'Slide deleted.',
    );
  }
}
