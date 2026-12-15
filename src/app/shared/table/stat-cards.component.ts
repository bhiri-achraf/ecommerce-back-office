import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { StatCard, StatTone } from './table.models';

/** The row of number cards above a list: "Products 25", "Active 19"… */
@Component({
  selector: 'app-stat-cards',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      @for (card of cards(); track card.label) {
        <li class="card flex flex-col gap-4 p-5">
          <span
            class="flex size-10 items-center justify-center rounded-xl text-white shadow-sm"
            [class]="tones[card.tone]"
          >
            <app-icon [name]="card.icon" class="size-5" />
          </span>
          <div class="flex flex-col gap-1">
            <p class="text-sm text-stone-500">{{ card.label }}</p>
            @if (card.value === null || card.value === undefined) {
              <span
                class="h-9 w-16 animate-pulse rounded-md bg-stone-100"
                aria-label="Loading"
              ></span>
            } @else {
              <p class="text-3xl font-semibold tracking-tight text-stone-900 tabular-nums">
                {{ card.value }}
              </p>
            }
          </div>
          @if (card.hint) {
            <p class="border-t border-stone-200 pt-3 text-xs text-stone-500">{{ card.hint }}</p>
          }
        </li>
      }
    </ul>
  `,
})
export class StatCardsComponent {
  readonly cards = input.required<StatCard[]>();

  protected readonly tones: Record<StatTone, string> = {
    pink: 'bg-linear-to-br from-pink-500 to-rose-500',
    blue: 'bg-linear-to-br from-sky-500 to-blue-600',
    green: 'bg-linear-to-br from-emerald-500 to-green-600',
    violet: 'bg-linear-to-br from-violet-500 to-fuchsia-500',
    amber: 'bg-linear-to-br from-amber-400 to-orange-500',
  };
}
