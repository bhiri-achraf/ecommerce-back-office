import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { CatalogApi } from '../../data/catalog.api';

@Component({
  selector: 'app-unit-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
  ],
  templateUrl: './unit-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnitFormComponent {
  private readonly api = inject(CatalogApi);

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, Validators.maxLength(255)]],
    code: ['', [Validators.required, Validators.maxLength(255)]],
    minimalQuantity: [null as number | null, Validators.min(1)],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.unit(id),
    (unit) => this.form.reset(unit),
  );

  protected save(): void {
    const body = this.form.getRawValue();
    const id = this.edit.id();
    this.state.submit(
      id ? this.api.updateUnit(id, body) : this.api.createUnit(body),
      (unit) => `Unit “${unit.label}” ${id ? 'saved' : 'created'}.`,
      (unit) => (id ? this.form.reset(unit) : this.form.reset()),
    );
  }
}
