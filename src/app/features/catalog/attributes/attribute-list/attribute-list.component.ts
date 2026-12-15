import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { DataTableComponent } from '../../../../shared/table/data-table.component';
import { CellDirective } from '../../../../shared/table/cell.directive';
import { RowMenuComponent } from '../../../../shared/table/row-menu.component';
import { StatCardsComponent } from '../../../../shared/table/stat-cards.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { ClientTableState } from '../../../../shared/table/table-state';
import { StatCard, TableColumn } from '../../../../shared/table/table.models';
import { CatalogApi } from '../../data/catalog.api';
import { Attribute, AttributeKind, AttributeValue } from '../../data/catalog.models';

type AttributeRow = Attribute & { values: AttributeValue[] };

@Component({
  selector: 'app-attribute-list',
  imports: [
    RouterLink,
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './attribute-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class AttributeListComponent {
  private readonly api = inject(CatalogApi);

  protected readonly kinds: { value: AttributeKind; label: string }[] = [
    { value: 'DROPDOWN', label: 'Dropdown' },
    { value: 'COLOR', label: 'Color' },
    { value: 'TEXT', label: 'Text' },
    { value: 'INTERVAL', label: 'Interval' },
  ];

  // each attribute with its values (one small request per attribute)
  protected readonly table = new ClientTableState<AttributeRow>(
    () =>
      this.api.attributes().pipe(
        switchMap((attributes) =>
          attributes.length
            ? forkJoin(
                attributes.map((a) =>
                  this.api.attributeValues(a.id).pipe(map((values) => ({ ...a, values }))),
                ),
              )
            : of([]),
        ),
        map((rows) => rows.sort((a, b) => a.position - b.position)),
      ),
    {
      text: (a) => [a.name, ...a.values.map((v) => v.label)].join(' '),
      sortBy: { name: (a) => a.name, values: (a) => a.values.length, position: (a) => a.position },
    },
  );

  protected readonly cards = computed<StatCard[]>(() => {
    const all = this.table.items();
    const ready = !(this.table.loading() && !all.length);
    return [
      {
        label: 'Attributes',
        value: ready ? all.length : null,
        icon: 'layers',
        tone: 'violet',
        hint: 'Color, size, material…',
      },
      {
        label: 'Values',
        value: ready ? all.reduce((n, a) => n + a.values.length, 0) : null,
        icon: 'tag',
        tone: 'blue',
        hint: 'Black, M, Cotton…',
      },
      {
        label: 'Shown in filters',
        value: ready ? all.filter((a) => a.visible).length : null,
        icon: 'eye',
        tone: 'green',
        hint: 'Customers can filter by them',
      },
    ];
  });

  protected readonly columns: TableColumn[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'kind', label: 'Display' },
    { key: 'values', label: 'Values', sortable: true },
    { key: 'position', label: 'Position', sortable: true, class: 'max-md:hidden' },
    { key: 'visible', label: 'Filters', class: 'max-lg:hidden' },
    { key: 'actions', label: 'Actions', align: 'end' },
  ];

  protected kindLabel(kind: AttributeKind): string {
    return this.kinds.find((k) => k.value === kind)?.label ?? kind;
  }

  protected setKind(value: string): void {
    this.table.setFilter(value ? (a) => a.kind === value : null);
  }

  protected remove(): void {
    this.table.confirm(
      (a) => this.api.deleteAttribute(a.id),
      (a) => `Attribute “${a.name}” deleted.`,
    );
  }
}
