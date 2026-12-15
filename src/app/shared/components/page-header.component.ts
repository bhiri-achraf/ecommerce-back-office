import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../icon/icon.component';

export interface Crumb {
  label: string;
  link?: string;
}

// Breadcrumb + title + description on the left, the page buttons (ng-content) on the right.
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="flex flex-col gap-1">
        @if (crumbs().length) {
          <nav aria-label="Breadcrumb">
            <ol class="flex flex-row flex-wrap items-center gap-1.5 text-sm text-stone-500">
              @for (crumb of crumbs(); track crumb.label; let last = $last) {
                <li class="flex flex-row items-center gap-1.5">
                  @if (crumb.link) {
                    <a [routerLink]="crumb.link" class="hover:text-stone-900">{{ crumb.label }}</a>
                  } @else {
                    <span class="text-stone-900" aria-current="page">{{ crumb.label }}</span>
                  }
                  @if (!last) {
                    <app-icon name="chevron-right" class="size-3.5 text-stone-400" />
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <div class="flex flex-row items-center gap-3">
          <h1 class="text-2xl font-semibold tracking-tight text-stone-900">{{ title() }}</h1>
          @if (badge()) {
            <span class="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">{{
              badge()
            }}</span>
          }
        </div>
        @if (description()) {
          <p class="text-sm text-stone-500">{{ description() }}</p>
        }
      </div>
      <div class="flex flex-row flex-wrap items-center gap-2">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly badge = input('');
  readonly crumbs = input<Crumb[]>([]);
}
