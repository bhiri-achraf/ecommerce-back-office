import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, switchMap } from 'rxjs';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { SLUG_PATTERN, slugify } from '../../../../shared/utils/slugify';
import { CatalogApi, categoryOptions } from '../../data/catalog.api';
import { Category } from '../../data/catalog.models';

@Component({
  selector: 'app-category-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
  ],
  templateUrl: './category-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryFormComponent {
  private readonly api = inject(CatalogApi);

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, Validators.maxLength(255)]],
    slug: ['', [Validators.required, Validators.maxLength(255), Validators.pattern(SLUG_PATTERN)]],
    parentId: [null as number | null],
    position: [0, Validators.min(0)],
    visible: [true],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.api.category(id),
    (category) => this.fill(category),
  );

  // reloaded after each save, so a new category can be the parent of the next one
  private readonly reload$ = new BehaviorSubject<void>(undefined);
  private readonly categories = toSignal(
    this.reload$.pipe(switchMap(() => this.api.categories())),
    {
      initialValue: [],
    },
  );

  /** a category can't go under itself or under one of its own children (a loop) */
  protected readonly parents = computed(() => {
    const all = this.categories();
    const blocked = new Set<number>();
    const self = this.edit.id();
    if (self !== null) {
      blocked.add(self);
      let added = true;
      while (added) {
        added = false;
        for (const c of all) {
          if (c.parentId !== null && blocked.has(c.parentId) && !blocked.has(c.id)) {
            blocked.add(c.id);
            added = true;
          }
        }
      }
    }
    return categoryOptions(all).filter((option) => !blocked.has(option.id));
  });

  constructor() {
    // the slug follows the name, until the user types in the slug field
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
      id ? this.api.updateCategory(id, body) : this.api.createCategory(body),
      (category) => `Category “${category.label}” ${id ? 'saved' : 'created'}.`,
      (category) => {
        if (id) {
          this.fill(category);
        } else {
          this.form.reset();
        }
        this.reload$.next();
      },
    );
  }

  private fill(category: Category): void {
    this.form.reset({
      label: category.label,
      slug: category.slug,
      parentId: category.parentId,
      position: category.position,
      visible: category.visible,
    });
  }
}
