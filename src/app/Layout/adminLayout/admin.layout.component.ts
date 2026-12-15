import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

// A first, simple version: the sidebar and the menu come later
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet],
  templateUrl: './admin.layout.component.html',
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly role = this.auth.payload()?.role;

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
