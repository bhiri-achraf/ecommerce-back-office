import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/auth/api-error';
import { DEMO_ACCOUNT } from '../../core/auth/demo-account';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  // ?returnUrl=/orders in the URL (the guard adds it)
  readonly returnUrl = input<string>();

  // filled with the public demo account, so a visitor only clicks "Sign in"
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: [DEMO_ACCOUNT.email, [Validators.required, Validators.email]],
    password: [DEMO_ACCOUNT.password, Validators.required],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  // the public read-only account, shown on the login page
  protected readonly demo = DEMO_ACCOUNT;

  protected useDemo(): void {
    this.form.setValue({ email: this.demo.email, password: this.demo.password });
    this.submit();
  }

  protected invalid(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        if (!this.auth.canEnter()) {
          // the password is right, but this back office is only for admins
          this.auth.logout();
          this.error.set('This account has no access to the back office.');
          return;
        }
        this.router.navigateByUrl(this.returnUrl() || '/');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
