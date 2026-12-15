import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * "Are you sure?" in a native <dialog> (Escape and the backdrop close it, focus is trapped).
 * Open it by setting [open] to true; it answers with (confirm) or (cancel).
 */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-stone-200 bg-white p-0 shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      (cancel)="$event.preventDefault(); cancel.emit()"
      (click)="onBackdrop($event)"
    >
      <div class="flex flex-col gap-5 p-6">
        <div class="flex flex-col gap-2">
          <h2 class="text-base font-semibold text-stone-900">{{ title() }}</h2>
          <p class="text-sm text-stone-600">{{ message() }}</p>
        </div>
        <div class="flex flex-row justify-end gap-2">
          <button type="button" class="btn-ghost" (click)="cancel.emit()">Cancel</button>
          <button type="button" class="btn-danger" [disabled]="busy()" (click)="confirm.emit()">
            {{ busy() ? 'Please wait…' : confirmLabel() }}
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly busy = input(false);
  readonly title = input('Are you sure?');
  readonly message = input('');
  readonly confirmLabel = input('Delete');
  readonly confirm = output();
  readonly cancel = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  // a click on the dark backdrop (the <dialog> itself, not its content) closes it
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.cancel.emit();
    }
  }
}
