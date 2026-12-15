import { Directive, TemplateRef, inject, input } from '@angular/core';
import { TableState } from './table-state';

export interface CellContext<T> {
  $implicit: T;
}

/**
 * The content of one column, for every row:
 *   <ng-template appCell="status" [appCellOf]="table" let-product> {{ product.status }} </ng-template>
 * appCellOf is only there so that let-product gets the row type of this table.
 */
@Directive({ selector: 'ng-template[appCell]' })
export class CellDirective<T extends { id: number }> {
  readonly key = input.required<string>({ alias: 'appCell' });
  readonly of = input.required<TableState<T>>({ alias: 'appCellOf' });
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T extends { id: number }>(
    _dir: CellDirective<T>,
    _ctx: unknown,
  ): _ctx is CellContext<T> {
    return true;
  }
}
