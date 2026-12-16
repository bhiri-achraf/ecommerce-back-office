import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { IconComponent } from '../../shared/icon/icon.component';
import { MENU, MenuGroup, isGroup } from './menu';

type OpenMenu = 'user-top' | 'user-side' | 'notifications' | null;

const COLLAPSED_KEY = 'bo.sidebar.collapsed';
const DESKTOP_QUERY = '(min-width: 64rem)'; // Tailwind `lg`

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet, IconComponent],
  templateUrl: './admin.layout.component.html',
  styleUrl: './admin.layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAll()',
    '(document:keydown.control.k)': 'focusSearch($event)',
    '(document:keydown.meta.k)': 'focusSearch($event)',
  },
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly menu = MENU;
  protected readonly isGroup = isGroup;
  protected readonly year = new Date().getFullYear();

  // desktop: icon-only rail, remembered between visits
  protected readonly collapsed = signal(readCollapsed());
  // mobile: the sidebar slides in over the page
  protected readonly mobileOpen = signal(false);
  protected readonly openMenu = signal<OpenMenu>(null);
  // the groups the user opened (by label)
  private readonly openGroups = signal<Set<string>>(new Set());

  protected readonly user = this.auth.user;
  protected readonly readOnly = this.auth.readOnly;
  protected readonly displayName = computed(() => this.user()?.username || 'Admin');
  protected readonly initials = computed(() =>
    this.displayName()
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );

  constructor() {
    this.auth.me().pipe(takeUntilDestroyed()).subscribe();

    effect(() => {
      try {
        localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
      } catch {
        // storage blocked (private mode): just not remembered
      }
    });

    // a group with the current page inside is open; navigating closes the drawer and dropdowns
    this.openActiveGroup();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.openActiveGroup();
        this.closeAll();
      });
  }

  protected isOpen(group: MenuGroup): boolean {
    return this.openGroups().has(group.label);
  }

  protected isGroupActive(group: MenuGroup): boolean {
    return group.children.some((child) => this.router.isActive(child.path, MATCH_SUBPATHS));
  }

  protected toggleGroup(group: MenuGroup): void {
    // in the icon-only rail, a click on a group opens the sidebar on that group
    if (this.collapsed() && isDesktop()) {
      this.collapsed.set(false);
      this.openGroups.update((open) => new Set(open).add(group.label));
      return;
    }
    this.openGroups.update((open) => {
      const next = new Set(open);
      if (next.has(group.label)) {
        next.delete(group.label);
      } else {
        next.add(group.label);
      }
      return next;
    });
  }

  protected toggleSidebar(): void {
    if (isDesktop()) {
      this.collapsed.update((value) => !value);
    } else {
      this.mobileOpen.update((value) => !value);
    }
  }

  protected toggleMenu(menu: Exclude<OpenMenu, null>): void {
    this.openMenu.update((current) => (current === menu ? null : menu));
  }

  protected closeAll(): void {
    this.openMenu.set(null);
    this.mobileOpen.set(false);
  }

  // a click outside any [data-menu] closes the open dropdown
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (!target?.closest('[data-menu]')) {
      this.openMenu.set(null);
    }
  }

  protected focusSearch(event: Event): void {
    event.preventDefault();
    document.getElementById('global-search')?.focus();
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }

  private openActiveGroup(): void {
    for (const section of this.menu) {
      for (const item of section.items) {
        if (isGroup(item) && this.isGroupActive(item)) {
          this.openGroups.update((open) => new Set(open).add(item.label));
        }
      }
    }
  }
}

const MATCH_SUBPATHS: IsActiveMatchOptions = {
  paths: 'subset',
  queryParams: 'ignored',
  fragment: 'ignored',
  matrixParams: 'ignored',
};

function isDesktop(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}
