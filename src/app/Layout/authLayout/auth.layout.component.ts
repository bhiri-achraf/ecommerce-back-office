import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './auth.layout.component.html',
  styleUrl: './auth.layout.component.css',
})
export class AuthLayoutComponent {
  protected readonly year = new Date().getFullYear();

  protected readonly features = [
    'Products, stock and prices in one place',
    'Follow every order from payment to delivery',
    'Coupons, reviews and refunds under control',
  ];
}
