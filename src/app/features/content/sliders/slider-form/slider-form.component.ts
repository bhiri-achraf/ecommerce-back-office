import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { ContentApi, Slider } from '../../data/content.api';

const URL_PATTERN = /^https?:\/\/\S+$/;

@Component({
  selector: 'app-slider-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
    IconComponent,
  ],
  templateUrl: './slider-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderFormComponent {
  private readonly api = inject(ContentApi);

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', Validators.maxLength(255)],
    description: ['', Validators.maxLength(255)],
    imageUrl: [
      '',
      [Validators.required, Validators.maxLength(2000), Validators.pattern(URL_PATTERN)],
    ],
    linkUrl: ['', Validators.maxLength(2000)],
    position: [0, Validators.min(0)],
    visible: [true],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.slider(id),
    (slider) => this.fill(slider),
  );

  /** null in the backend = an empty box here */
  private fill(slider: Slider): void {
    this.form.reset({
      title: slider.title ?? '',
      description: slider.description ?? '',
      imageUrl: slider.imageUrl,
      linkUrl: slider.linkUrl ?? '',
      position: slider.position ?? 0,
      visible: slider.visible,
    });
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const body = {
      ...v,
      title: v.title || null,
      description: v.description || null,
      linkUrl: v.linkUrl || null,
    };
    const id = this.edit.id();
    this.state.submit(
      id ? this.api.updateSlider(id, body) : this.api.createSlider(body),
      () => (id ? 'Slide saved.' : 'Slide created.'),
      (slider) => (id ? this.fill(slider) : this.form.reset()),
    );
  }
}
