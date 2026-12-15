import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

// What an edit page shows until the item is loaded: "Loading…", or why it failed.
@Component({
  selector: 'app-edit-loading',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as error) {
      <div class="alert-error flex flex-col gap-2" role="alert">
        <p>{{ error }}</p>
        <a [routerLink]="backLink()" class="font-medium underline">{{ backLabel() }}</a>
      </div>
    } @else if (loading()) {
      <div class="flex flex-row items-center gap-3 text-sm text-stone-500" role="status">
        <span
          class="size-4 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900"
        ></span>
        Loading…
      </div>
    }
  `,
})
export class EditLoadingComponent {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly backLink = input.required<string>();
  readonly backLabel = input('Back to the list');
}
