import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { AuthService } from '../../core/auth/auth.service';

/**
 * The "⋮" button at the end of a row; its items go inside:
 *   <app-row-menu label="Actions for Denim jacket"><button class="menu-item">Delete</button></app-row-menu>
 * The menu is a native popover: it sits above the table (no cut by the scroll box)
 * and closes by itself on Escape or a click outside.
 */
@Component({
  selector: 'app-row-menu',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-flex',
    '(window:scroll)': 'close()',
    '(window:resize)': 'close()',
  },
  template: `
    @if (!readOnly()) {
    <button
      #button
      type="button"
      class="icon-btn size-9 border border-stone-200"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="label()"
      (click)="toggle()"
    >
      <app-icon name="more-vertical" class="size-4" />
    </button>
    <div
      #menu
      popover
      role="menu"
      class="m-0 min-w-44 flex-col gap-0.5 rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg shadow-stone-900/10 [inset:auto] open:flex motion-safe:animate-pop"
      [style.top.px]="top()"
      [style.right.px]="right()"
      (toggle)="open.set(menu.matches(':popover-open'))"
      (click)="close()"
    >
      <ng-content />
    </div>
    }
  `,
})
export class RowMenuComponent {
  readonly label = input('Actions');
  // the read-only demo account gets no edit / delete menu
  protected readonly readOnly = inject(AuthService).readOnly;
  protected readonly open = signal(false);
  protected readonly top = signal(0);
  protected readonly right = signal(0);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');

  protected toggle(): void {
    const menu = this.menu().nativeElement;
    if (this.open()) {
      menu.hidePopover();
      return;
    }
    // under the button, right edges lined up; above it when there is no room below
    const box = this.button().nativeElement.getBoundingClientRect();
    this.right.set(window.innerWidth - box.right);
    menu.showPopover();
    const below = box.bottom + 6;
    this.top.set(
      below + menu.offsetHeight > window.innerHeight ? box.top - 6 - menu.offsetHeight : below,
    );
  }

  protected close(): void {
    if (this.open()) {
      this.menu().nativeElement.hidePopover();
    }
  }
}
