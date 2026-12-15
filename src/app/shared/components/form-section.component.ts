import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// A white card with a title: one part of a form ("Basic information", "Pricing"…).
// A button can go top-right with the attribute sectionAction.
@Component({
  selector: 'app-form-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="card flex flex-col gap-5 p-5 sm:p-6">
      <div class="flex flex-row items-start justify-between gap-4">
        <div class="flex flex-col gap-1">
          <h2 class="text-base font-semibold text-stone-900">{{ title() }}</h2>
          @if (description()) {
            <p class="text-sm text-stone-500">{{ description() }}</p>
          }
        </div>
        <ng-content select="[sectionAction]" />
      </div>
      <ng-content />
    </section>
  `,
})
export class FormSectionComponent {
  readonly title = input.required<string>();
  readonly description = input('');
}
