import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, map, shareReplay, tap, throwError } from 'rxjs';
import {
  LoginRequest,
  RegisterRequest,
  TokenPayload,
  TokenResponse,
  UserResponse,
} from './auth.models';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly token = signal<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY));

  // the refresh that is running now, shared by every request that waits for it
  private refreshing$: Observable<string> | null = null;

  readonly accessToken = this.token.asReadonly();

  // the logged-in user (GET /api/me), loaded by the admin layout
  private readonly currentUser = signal<UserResponse | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly payload = computed(() => readPayload(this.token()));
  readonly isAdmin = computed(() => {
    const role = this.payload()?.role;
    return role === 'ADMIN' || role === 'SUPERADMIN';
  });
  // the demo account: it sees every admin page, but the backend refuses its changes
  readonly readOnly = computed(() => this.payload()?.role === 'VIEWER');
  // who may open the back office at all
  readonly canEnter = computed(() => this.isAdmin() || this.readOnly());

  login(request: LoginRequest): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>('/api/auth/login', request)
      .pipe(tap((tokens) => this.saveTokens(tokens)));
  }

  register(request: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>('/api/auth/register', request);
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>('/api/me').pipe(tap((user) => this.currentUser.set(user)));
  }

  // Gets a new access token with the refresh token, and returns it.
  // The backend accepts each refresh token only ONE time (it gives a new one each time).
  // So if 3 requests get a 401 together, they must share the same refresh call:
  // 3 calls would send the same old token 3 times, and 2 of them would fail.
  refresh(): Observable<string> {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token'));
    }
    if (!this.refreshing$) {
      this.refreshing$ = this.http.post<TokenResponse>('/api/auth/refresh', { refreshToken }).pipe(
        tap((tokens) => this.saveTokens(tokens)),
        map((tokens) => tokens.accessToken),
        finalize(() => (this.refreshing$ = null)),
        shareReplay(1),
      );
    }
    return this.refreshing$;
  }

  hasRefreshToken(): boolean {
    return localStorage.getItem(REFRESH_TOKEN_KEY) !== null;
  }

  logout(): void {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    this.clearTokens();
    if (refreshToken) {
      // tell the backend to cancel this session; nothing to do if it fails
      this.http.post('/api/auth/logout', { refreshToken }).subscribe({ error: () => {} });
    }
  }

  // "is still valid" is checked here only to hide pages; the backend checks it for real
  isTokenValid(): boolean {
    const payload = this.payload();
    return payload !== null && payload.exp * 1000 > Date.now();
  }

  clearTokens(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    this.token.set(null);
    this.currentUser.set(null);
  }

  private saveTokens(tokens: TokenResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    this.token.set(tokens.accessToken);
  }
}

// A JWT is "header.payload.signature". The payload is base64url JSON: anyone can read it.
function readPayload(token: string | null): TokenPayload | null {
  if (!token) {
    return null;
  }
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64)) as TokenPayload;
  } catch {
    return null;
  }
}
