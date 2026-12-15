import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { toMillimes } from '../../../../shared/utils/money';
import { Coupon, CouponKind, CouponRequest, SalesApi } from '../../data/sales.api';

/** "2027-01-01T00:00:00Z" → "2027-01-01T01:00": the local time a datetime-local box shows */
function toLocalInput(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// the same two rules as CouponRequest in the backend, checked before sending
function couponRules(group: AbstractControl): ValidationErrors | null {
  const { kind, value, startsAt, endsAt } = group.value;
  const errors: ValidationErrors = {};
  if (kind === 'PERCENT' && value > 100) {
    errors['percentTooBig'] = true;
  }
  if (startsAt && endsAt && endsAt <= startsAt) {
    errors['endsBeforeStart'] = true;
  }
  return Object.keys(errors).length ? errors : null;
}

@Component({
  selector: 'app-coupon-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
  ],
  templateUrl: './coupon-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouponFormComponent {
  private readonly api = inject(SalesApi);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      code: [
        '',
        [Validators.required, Validators.maxLength(50), Validators.pattern(/^[A-Za-z0-9_-]+$/)],
      ],
      kind: ['PERCENT' as CouponKind],
      value: [null as number | null, [Validators.required, Validators.min(0.01)]],
      minSubtotal: [null as number | null, Validators.min(0)],
      startsAt: [''],
      endsAt: [''],
      maxUses: [null as number | null, Validators.min(1)],
      maxUsesPerUser: [null as number | null, Validators.min(1)],
      active: [true],
    },
    { validators: couponRules },
  );
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.coupon(id),
    (coupon) => this.fill(coupon),
  );

  /** the backend's units back to what the form shows: 1000 → 10 %, millimes → TND */
  private fill(coupon: Coupon): void {
    this.form.reset({
      code: coupon.code,
      kind: coupon.kind,
      value: coupon.kind === 'PERCENT' ? coupon.value / 100 : coupon.value / 1000,
      minSubtotal: coupon.minSubtotal === null ? null : coupon.minSubtotal / 1000,
      startsAt: toLocalInput(coupon.startsAt),
      endsAt: toLocalInput(coupon.endsAt),
      maxUses: coupon.maxUses,
      maxUsesPerUser: coupon.maxUsesPerUser,
      active: coupon.active,
    });
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const body: CouponRequest = {
      code: v.code.toUpperCase(),
      kind: v.kind,
      // 10 % is sent as 1000 (hundredths of a percent); a fixed amount in millimes
      value: v.kind === 'PERCENT' ? Math.round((v.value ?? 0) * 100) : (toMillimes(v.value) ?? 0),
      minSubtotal: toMillimes(v.minSubtotal),
      startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : null,
      endsAt: v.endsAt ? new Date(v.endsAt).toISOString() : null,
      maxUses: v.maxUses,
      maxUsesPerUser: v.maxUsesPerUser,
      active: v.active,
    };
    const id = this.edit.id();
    this.state.submit(
      id ? this.api.updateCoupon(id, body) : this.api.createCoupon(body),
      (coupon) => `Coupon ${coupon.code} ${id ? 'saved' : 'created'}.`,
      (coupon) => (id ? this.fill(coupon) : this.form.reset()),
    );
  }

  protected summary(): string {
    const v = this.form.getRawValue();
    if (!v.value) {
      return 'Enter a value to see the summary.';
    }
    const off = v.kind === 'PERCENT' ? `${v.value}% off` : `${v.value.toFixed(3)} TND off`;
    const min = v.minSubtotal ? ` on carts from ${v.minSubtotal.toFixed(3)} TND` : '';
    const uses = v.maxUsesPerUser ? `, ${v.maxUsesPerUser} time(s) per customer` : '';
    return `${off}${min}${uses}.`;
  }
}
