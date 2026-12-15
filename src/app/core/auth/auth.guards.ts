import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

// The admin pages: only for a logged-in ADMIN or SUPERADMIN
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const toLogin = inject(Router).createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },
  });

  if (auth.isTokenValid()) {
    return auth.isAdmin() ? true : toLogin;
  }
  if (!auth.hasRefreshToken()) {
    return toLogin;
  }
  // the access token is too old (the page was closed for a while): try to get a new one
  return auth.refresh().pipe(
    map(() => (auth.isAdmin() ? true : toLogin)),
    catchError(() => {
      auth.clearTokens();
      return of(toLogin);
    }),
  );
};

// The auth pages: an admin who is already logged in goes to the dashboard
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isTokenValid() && auth.isAdmin()) {
    return inject(Router).createUrlTree(['/']);
  }
  return true;
};
