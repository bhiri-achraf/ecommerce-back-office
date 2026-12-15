import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col gap-8">
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-semibold text-stone-900">Hello {{ user()?.username }}</h1>
        <p class="text-sm text-stone-500">Here is what's happening in your shop.</p>
      </div>
    </section>
  `,
})
export class DashboardComponent {
  // loaded once by the admin layout (GET /api/me)
  protected readonly user = inject(AuthService).user;
}
