import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { SLUG_PATTERN, slugify } from '../../../../shared/utils/slugify';
import { CatalogApi } from '../../data/catalog.api';

@Component({
  selector: 'app-tag-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
  ],
  templateUrl: './tag-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagFormComponent {
  private readonly api = inject(CatalogApi);

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, Validators.maxLength(255)]],
    slug: ['', [Validators.required, Validators.maxLength(255), Validators.pattern(SLUG_PATTERN)]],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.tag(id),
    (tag) => this.form.reset(tag),
  );

  constructor() {
    this.form.controls.label.valueChanges.pipe(takeUntilDestroyed()).subscribe((label) => {
      // when editing, the slug stays: changing it breaks the links already shared
      if (!this.form.controls.slug.dirty && !this.edit.isEdit()) {
        this.form.controls.slug.setValue(slugify(label));
      }
    });
  }

  protected save(): void {
    const body = this.form.getRawValue();
    const id = this.edit.id();
    this.state.submit(
      id ? this.api.updateTag(id, body) : this.api.createTag(body),
      (tag) => `Tag “${tag.label}” ${id ? 'saved' : 'created'}.`,
      (tag) => (id ? this.form.reset(tag) : this.form.reset()),
    );
  }
}
