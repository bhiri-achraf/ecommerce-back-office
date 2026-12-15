import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DataTableComponent } from '../../../../shared/table/data-table.component';
import { CellDirective } from '../../../../shared/table/cell.directive';
import { RowMenuComponent } from '../../../../shared/table/row-menu.component';
import { StatCardsComponent } from '../../../../shared/table/stat-cards.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { ServerTableState } from '../../../../shared/table/table-state';
import { statsFor } from '../../../../shared/table/stats';
import { StatCard, TableColumn } from '../../../../shared/table/table.models';
import { AuthService } from '../../../../core/auth/auth.service';
import { UserRole } from '../../../../core/auth/auth.models';
import { AdminUser, UserFilters, UsersApi } from '../../data/users.api';

@Component({
  selector: 'app-user-list',
  imports: [
    DataTableComponent,
    CellDirective,
    RowMenuComponent,
    StatCardsComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './user-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
})
export class UserListComponent {
  private readonly api = inject(UsersApi);
  protected readonly me = inject(AuthService).user;

  protected readonly table = new ServerTableState<AdminUser, UserFilters>(
    (query) => this.api.users(query),
    { filters: { role: null, active: null, verified: null } },
  );

  private readonly stats = statsFor(this.table, () => this.api.stats());
  protected readonly cards = computed<StatCard[]>(() => {
    const s = this.stats();
    return [
      {
        label: 'Users',
        value: s?.total,
        icon: 'customers',
        tone: 'violet',
        hint: s ? `${s.inactive} turned off` : '',
      },
      { label: 'Customers', value: s?.customers, icon: 'orders', tone: 'green', hint: 'Can shop' },
      {
        label: 'Admins',
        value: s?.admins,
        icon: 'shield',
        tone: 'blue',
        hint: 'Can open this back office',
      },
      {
        label: 'Email not verified',
        value: s?.notVerified,
        icon: 'mail',
        tone: 'amber',
        hint: 'Never clicked the link',
      },
    ];
  });

  protected readonly columns = computed<TableColumn[]>(() => {
    const f = this.table.filters();
    return [
      { key: 'username', label: 'User', sortable: true },
      { key: 'phone', label: 'Phone', class: 'max-lg:hidden' },
      { key: 'role', label: 'Role', sortable: true, hidden: f.role !== null },
      { key: 'verified', label: 'Email', class: 'max-md:hidden', hidden: f.verified !== null },
      { key: 'active', label: 'Account', hidden: f.active !== null },
      { key: 'actions', label: 'Actions', align: 'end' },
    ];
  });

  protected readonly roles: { value: UserRole; label: string }[] = [
    { value: 'CLIENT', label: 'Customers' },
    { value: 'ADMIN', label: 'Admins' },
    { value: 'SUPERADMIN', label: 'Super admins' },
  ];

  protected setRole(value: string): void {
    this.table.setFilter('role', value ? (value as UserRole) : null);
  }

  /** '' = all, 'true' / 'false' */
  protected setActive(value: string): void {
    this.table.setFilter('active', value ? value === 'true' : null);
  }

  protected setVerified(value: string): void {
    this.table.setFilter('verified', value ? value === 'true' : null);
  }

  protected initials(u: AdminUser): string {
    return (u.username || u.email).slice(0, 2).toUpperCase();
  }

  protected deactivate(): void {
    this.table.confirm(
      (u) => this.api.deactivate(u.id),
      (u) => `${u.username} can no longer log in.`,
    );
  }
}
