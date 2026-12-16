import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

// The admin pages: only for a logged-in ADMIN, SUPERADMIN or VIEWER (read-only demo)
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const toLogin = inject(Router).createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },
  });

  if (auth.isTokenValid()) {
    return auth.canEnter() ? true : toLogin;
  }
  if (!auth.hasRefreshToken()) {
    return toLogin;
  }
  // the access token is too old (the page was closed for a while): try to get a new one
  return auth.refresh().pipe(
    map(() => (auth.canEnter() ? true : toLogin)),
    catchError(() => {
      auth.clearTokens();
      return of(toLogin);
    }),
  );
};

// The auth pages: an admin who is already logged in goes to the dashboard
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isTokenValid() && auth.canEnter()) {
    return inject(Router).createUrlTree(['/']);
  }
  return true;
};

// The add / edit pages: a read-only VIEWER goes back to the list instead
export const writeGuard: CanActivateFn = (route) => {
  if (!inject(AuthService).readOnly()) {
    return true;
  }
  const list = route.pathFromRoot
    .flatMap((r) => r.url.map((segment) => segment.path))
    .slice(0, 1);
  return inject(Router).createUrlTree(list.length ? list : ['/']);
};
