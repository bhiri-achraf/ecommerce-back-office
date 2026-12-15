import { signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Observable } from 'rxjs';
import { errorMessage, fieldErrors } from '../../core/auth/api-error';

/**
 * What every form needs around its submit: saving, the error message,
 * the backend field errors (400) and the success message.
 */
export class FormState {
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly serverErrors = signal<Record<string, string>>({});
  readonly success = signal<string | null>(null);

  constructor(private readonly form: AbstractControl) {}

  /** red when the user left it wrong, or when the backend refused it */
  invalid(path: string): boolean {
    const control = this.form.get(path);
    return (!!control && control.invalid && control.touched) || !!this.serverErrors()[path];
  }

  /** the backend message when there is one, otherwise ours */
  message(path: string, fallback: string): string {
    return this.serverErrors()[path] || fallback;
  }

  /** subscribe to save$; on success show the message and call done */
  submit<T>(
    save$: Observable<T>,
    success: (result: T) => string,
    done?: (result: T) => void,
  ): void {
    this.success.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Some fields need your attention.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.serverErrors.set({});
    save$.subscribe({
      next: (result) => {
        this.saving.set(false);
        this.success.set(success(result));
        done?.(result);
      },
      error: (err) => {
        this.saving.set(false);
        this.serverErrors.set(fieldErrors(err));
        this.error.set(errorMessage(err));
      },
    });
  }
}
