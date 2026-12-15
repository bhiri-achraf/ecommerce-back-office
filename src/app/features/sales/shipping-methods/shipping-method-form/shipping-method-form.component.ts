import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { toMillimes } from '../../../../shared/utils/money';
import { SalesApi, ShippingMethod } from '../../data/sales.api';

@Component({
  selector: 'app-shipping-method-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
  ],
  templateUrl: './shipping-method-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShippingMethodFormComponent {
  private readonly api = inject(SalesApi);

  // prices are typed in TND here and sent in millimes
  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, Validators.maxLength(255)]],
    price: [null as number | null, [Validators.required, Validators.min(0)]],
    freeAbove: [null as number | null, Validators.min(0)],
    active: [true],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.shippingMethod(id),
    (method) => this.fill(method),
  );

  /** the backend sends millimes, the form shows TND */
  private fill(method: ShippingMethod): void {
    this.form.reset({
      label: method.label,
      price: method.price / 1000,
      freeAbove: method.freeAbove === null ? null : method.freeAbove / 1000,
      active: method.active,
    });
  }

  protected save(): void {
    const value = this.form.getRawValue();
    const body = {
      label: value.label,
      price: toMillimes(value.price) ?? 0,
      freeAbove: toMillimes(value.freeAbove),
      active: value.active,
    };
    const id = this.edit.id();
    this.state.submit(
      id ? this.api.updateShippingMethod(id, body) : this.api.createShippingMethod(body),
      (method) => `Shipping method “${method.label}” ${id ? 'saved' : 'created'}.`,
      (method) => (id ? this.fill(method) : this.form.reset()),
    );
  }
}
