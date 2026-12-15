import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// The admin pages: only for a logged-in ADMIN or SUPERADMIN
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isTokenValid() && auth.isAdmin()) {
    return true;
  }
  return inject(Router).createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
};

// The auth pages: an admin who is already logged in goes to the dashboard
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isTokenValid() && auth.isAdmin()) {
    return inject(Router).createUrlTree(['/']);
  }
  return true;
};
