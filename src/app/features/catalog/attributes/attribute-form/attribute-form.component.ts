import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  catchError,
  concat,
  forkJoin,
  map,
  Observable,
  switchMap,
  tap,
  throwError,
  toArray,
} from 'rxjs';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { CatalogApi } from '../../data/catalog.api';
import { Attribute, AttributeKind, AttributeValue } from '../../data/catalog.models';

interface DraftValue {
  id?: number; // already saved
  label: string;
  colorCode: string;
}

@Component({
  selector: 'app-attribute-form',
  imports: [
    EditLoadingComponent,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormSectionComponent,
    IconComponent,
  ],
  templateUrl: './attribute-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttributeFormComponent {
  private readonly api = inject(CatalogApi);

  protected readonly kinds: { value: AttributeKind; label: string; hint: string }[] = [
    { value: 'DROPDOWN', label: 'Dropdown', hint: 'A list to choose from: S, M, L' },
    { value: 'COLOR', label: 'Color', hint: 'Shown as color dots' },
    { value: 'TEXT', label: 'Text', hint: 'Plain words: Cotton, Linen' },
    { value: 'INTERVAL', label: 'Interval', hint: 'A range: 0-3 months' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    kind: ['DROPDOWN' as AttributeKind],
    position: [0, Validators.min(0)],
    visible: [true],
  });
  protected readonly state = new FormState(this.form);
  /** from the route "…/:id/edit"; none on "…/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => forkJoin({ attribute: this.api.attribute(id), values: this.api.attributeValues(id) }),
    ({ attribute, values }) => this.fill(attribute, values),
  );
  /** saved values the user removed: deleted on save */
  private removed: { value: DraftValue; index: number }[] = [];

  // the values are saved after the attribute, one by one, in this order
  protected readonly values = signal<DraftValue[]>([]);
  /** Enter (or leaving the box) adds what was typed, then empties the box */
  protected addValue(input: HTMLInputElement): void {
    const label = input.value.trim();
    input.value = '';
    if (!label || this.values().some((v) => v.label.toLowerCase() === label.toLowerCase())) {
      return;
    }
    this.values.update((list) => [...list, { label, colorCode: '#000000' }]);
  }

  protected removeValue(index: number): void {
    const value = this.values()[index];
    if (value.id !== undefined) {
      this.removed.push({ value, index });
    }
    this.values.update((list) => list.filter((_, i) => i !== index));
  }

  protected setColor(index: number, colorCode: string): void {
    this.values.update((list) => list.map((v, i) => (i === index ? { ...v, colorCode } : v)));
  }

  protected save(): void {
    const id = this.edit.id();
    const values = this.values();
    const attribute$ = id
      ? this.api.updateAttribute(id, this.form.getRawValue())
      : this.api.createAttribute(this.form.getRawValue());
    const save$ = attribute$.pipe(
      switchMap((attribute) =>
        concat(...this.valueTasks(attribute.id)).pipe(
          toArray(),
          map(() => attribute),
        ),
      ),
    );
    this.state.submit(
      save$,
      (attribute) =>
        `Attribute “${attribute.name}” ${id ? 'saved' : 'created'} with ${values.length} value(s).`,
      () => {
        if (!id) {
          this.form.reset();
          this.values.set([]);
        }
      },
    );
  }

  /**
   * Deletes first, then each value in order (its position = its place in the list).
   * Each step marks itself as done, so saving again after an error repeats nothing.
   */
  private valueTasks(attributeId: number): Observable<unknown>[] {
    const isColor = this.form.controls.kind.value === 'COLOR';
    const deletes = this.removed.map((entry) =>
      this.api.deleteAttributeValue(attributeId, entry.value.id ?? 0).pipe(
        tap(() => (this.removed = this.removed.filter((r) => r !== entry))),
        // refused (a variant uses it): it goes back in the list, so the next save doesn't try again
        catchError((err: unknown) => {
          this.removed = this.removed.filter((r) => r !== entry);
          this.values.update((list) => [
            ...list.slice(0, entry.index),
            entry.value,
            ...list.slice(entry.index),
          ]);
          return throwError(() => err);
        }),
      ),
    );
    const saves = this.values().map((value, position) => {
      const body = {
        label: value.label,
        colorCode: isColor ? value.colorCode.toUpperCase() : null,
        position,
      };
      return value.id !== undefined
        ? this.api.updateAttributeValue(attributeId, value.id, body)
        : this.api
            .createAttributeValue(attributeId, body)
            .pipe(tap((saved) => this.setId(value.label, saved.id)));
    });
    return [...deletes, ...saves];
  }

  private setId(label: string, id: number): void {
    this.values.update((list) => list.map((v) => (v.label === label ? { ...v, id } : v)));
  }

  private fill(attribute: Attribute, values: AttributeValue[]): void {
    this.form.reset({
      name: attribute.name,
      kind: attribute.kind,
      position: attribute.position,
      visible: attribute.visible,
    });
    this.removed = [];
    this.values.set(
      [...values]
        .sort((x, y) => x.position - y.position)
        .map((v) => ({ id: v.id, label: v.label, colorCode: v.colorCode ?? '#000000' })),
    );
  }
}
