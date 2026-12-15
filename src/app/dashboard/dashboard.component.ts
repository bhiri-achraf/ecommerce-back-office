import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-dashboard',
  template: `
    <h1 class="text-2xl font-semibold text-gray-900">Hello {{ me()?.username }}</h1>
    <p class="mt-1 text-sm text-gray-500">{{ me()?.email }}</p>
  `,
})
export class DashboardComponent {
  // GET /api/me: the interceptor adds the token
  protected readonly me = toSignal(inject(AuthService).me());
}
