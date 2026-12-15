import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { UserRole } from '../../../core/auth/auth.models';
import { Page, PageQuery, toParams } from '../../../shared/table/table.models';

export interface AdminUser {
  id: number;
  email: string;
  username: string;
  phoneNumber: string | null;
  emailVerifiedAt: string | null;
  userRole: UserRole;
  companyRef: string | null;
  type: 'PERSON' | 'COMPANY';
  avatarUrl: string | null;
  active: boolean;
}

export interface UserFilters {
  role: UserRole | null;
  active: boolean | null;
  verified: boolean | null;
}

export interface UserStats {
  total: number;
  customers: number;
  admins: number;
  notVerified: number;
  inactive: number;
}

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);

  users(query: PageQuery & UserFilters): Observable<Page<AdminUser>> {
    return this.http.get<Page<AdminUser>>('/api/admin/users', { params: toParams(query) });
  }

  stats(): Observable<UserStats> {
    return this.http.get<UserStats>('/api/admin/users/stats');
  }

  /** the backend keeps the account (orders point to it): "delete" only turns it off */
  deactivate(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/users/${id}`);
  }
}
