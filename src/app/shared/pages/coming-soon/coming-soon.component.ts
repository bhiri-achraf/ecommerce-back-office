import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../icon/icon.component';

// Shown for the menu pages that aren't built yet. The route gives the title: data: { title: '…' }
@Component({
  selector: 'app-coming-soon',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col gap-8">
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-semibold text-stone-900">{{ title() }}</h1>
        <p class="text-sm text-stone-500">This page is not built yet.</p>
      </div>
      <div class="card flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span
          class="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600"
        >
          <app-icon name="construction" class="size-6" />
        </span>
        <div class="flex flex-col gap-1">
          <p class="font-semibold text-stone-900">Coming soon</p>
          <p class="text-sm text-stone-500">
            {{ note() || 'This page is the next step.' }}
          </p>
        </div>
        <div class="flex flex-row flex-wrap justify-center gap-2">
          @if (addLink()) {
            <a [routerLink]="addLink()" class="btn-dark">
              <app-icon name="plus" class="size-4" /> {{ addLabel() }}
            </a>
          }
          <a routerLink="/dashboard" class="btn-secondary">Back to the dashboard</a>
        </div>
      </div>
    </section>
  `,
})
export class ComingSoonComponent {
  readonly title = input('Coming soon');
  // from the route data: the "Add …" form of this page
  readonly addLink = input('');
  readonly addLabel = input('');
  readonly note = input('');
}
