import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './Layout/authLayout/auth.layout.component';
import { AdminLayoutComponent } from './Layout/adminLayout/admin.layout.component';
import { adminGuard, guestGuard, writeGuard } from './core/auth/auth.guards';

const comingSoon = () =>
  import('./shared/pages/coming-soon/coming-soon.component').then((m) => m.ComingSoonComponent);

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        title: 'Log in',
        loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
      },
      // sign-up is closed on the public demo: accounts are made by a SUPERADMIN
      { path: 'register', redirectTo: 'login' },
      {
        path: 'forgot-password',
        title: 'Forgot password',
        loadComponent: () =>
          import('./auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent,
          ),
      },
      {
        path: 'reset-password',
        title: 'Reset password',
        loadComponent: () =>
          import('./auth/reset-password/reset-password.component').then(
            (m) => m.ResetPasswordComponent,
          ),
      },
    ],
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () =>
          import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      // the pages of the menu that aren't built yet
      {
        path: 'products',
        title: 'Products',
        loadComponent: () =>
          import('./features/catalog/products/product-list/product-list.component').then(
            (m) => m.ProductListComponent,
          ),
      },
      {
        path: 'products/new',
        canActivate: [writeGuard],
        title: 'Add product',
        loadComponent: () =>
          import('./features/catalog/products/product-form/product-form.component').then(
            (m) => m.ProductFormComponent,
          ),
      },
      {
        path: 'products/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit product',
        loadComponent: () =>
          import('./features/catalog/products/product-form/product-form.component').then(
            (m) => m.ProductFormComponent,
          ),
      },
      {
        path: 'categories',
        title: 'Categories',
        loadComponent: () =>
          import('./features/catalog/categories/category-list/category-list.component').then(
            (m) => m.CategoryListComponent,
          ),
      },
      {
        path: 'categories/new',
        canActivate: [writeGuard],
        title: 'Add category',
        loadComponent: () =>
          import('./features/catalog/categories/category-form/category-form.component').then(
            (m) => m.CategoryFormComponent,
          ),
      },
      {
        path: 'categories/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit category',
        loadComponent: () =>
          import('./features/catalog/categories/category-form/category-form.component').then(
            (m) => m.CategoryFormComponent,
          ),
      },
      {
        path: 'attributes',
        title: 'Attributes',
        loadComponent: () =>
          import('./features/catalog/attributes/attribute-list/attribute-list.component').then(
            (m) => m.AttributeListComponent,
          ),
      },
      {
        path: 'attributes/new',
        canActivate: [writeGuard],
        title: 'Add attribute',
        loadComponent: () =>
          import('./features/catalog/attributes/attribute-form/attribute-form.component').then(
            (m) => m.AttributeFormComponent,
          ),
      },
      {
        path: 'attributes/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit attribute',
        loadComponent: () =>
          import('./features/catalog/attributes/attribute-form/attribute-form.component').then(
            (m) => m.AttributeFormComponent,
          ),
      },
      {
        path: 'units',
        title: 'Units',
        loadComponent: () =>
          import('./features/catalog/units/unit-list/unit-list.component').then(
            (m) => m.UnitListComponent,
          ),
      },
      {
        path: 'units/new',
        canActivate: [writeGuard],
        title: 'Add unit',
        loadComponent: () =>
          import('./features/catalog/units/unit-form/unit-form.component').then(
            (m) => m.UnitFormComponent,
          ),
      },
      {
        path: 'units/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit unit',
        loadComponent: () =>
          import('./features/catalog/units/unit-form/unit-form.component').then(
            (m) => m.UnitFormComponent,
          ),
      },
      {
        path: 'tags',
        title: 'Tags',
        loadComponent: () =>
          import('./features/catalog/tags/tag-list/tag-list.component').then(
            (m) => m.TagListComponent,
          ),
      },
      {
        path: 'tags/new',
        canActivate: [writeGuard],
        title: 'Add tag',
        loadComponent: () =>
          import('./features/catalog/tags/tag-form/tag-form.component').then(
            (m) => m.TagFormComponent,
          ),
      },
      {
        path: 'tags/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit tag',
        loadComponent: () =>
          import('./features/catalog/tags/tag-form/tag-form.component').then(
            (m) => m.TagFormComponent,
          ),
      },
      {
        path: 'orders',
        title: 'Orders',
        data: {
          title: 'Orders',
          note: 'The backend has no admin list of orders yet (GET /api/admin/orders).',
        },
        loadComponent: comingSoon,
      },
      {
        path: 'shipping-methods',
        title: 'Shipping methods',
        loadComponent: () =>
          import('./features/sales/shipping-methods/shipping-method-list/shipping-method-list.component').then(
            (m) => m.ShippingMethodListComponent,
          ),
      },
      {
        path: 'shipping-methods/new',
        canActivate: [writeGuard],
        title: 'Add shipping method',
        loadComponent: () =>
          import('./features/sales/shipping-methods/shipping-method-form/shipping-method-form.component').then(
            (m) => m.ShippingMethodFormComponent,
          ),
      },
      {
        path: 'shipping-methods/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit shipping method',
        loadComponent: () =>
          import('./features/sales/shipping-methods/shipping-method-form/shipping-method-form.component').then(
            (m) => m.ShippingMethodFormComponent,
          ),
      },
      {
        path: 'coupons',
        title: 'Coupons',
        loadComponent: () =>
          import('./features/sales/coupons/coupon-list/coupon-list.component').then(
            (m) => m.CouponListComponent,
          ),
      },
      {
        path: 'coupons/new',
        canActivate: [writeGuard],
        title: 'Add coupon',
        loadComponent: () =>
          import('./features/sales/coupons/coupon-form/coupon-form.component').then(
            (m) => m.CouponFormComponent,
          ),
      },
      {
        path: 'coupons/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit coupon',
        loadComponent: () =>
          import('./features/sales/coupons/coupon-form/coupon-form.component').then(
            (m) => m.CouponFormComponent,
          ),
      },
      {
        path: 'reviews',
        title: 'Reviews',
        loadComponent: () =>
          import('./features/sales/reviews/review-list/review-list.component').then(
            (m) => m.ReviewListComponent,
          ),
      },
      {
        path: 'sliders',
        title: 'Sliders',
        loadComponent: () =>
          import('./features/content/sliders/slider-list/slider-list.component').then(
            (m) => m.SliderListComponent,
          ),
      },
      {
        path: 'sliders/new',
        canActivate: [writeGuard],
        title: 'Add slide',
        loadComponent: () =>
          import('./features/content/sliders/slider-form/slider-form.component').then(
            (m) => m.SliderFormComponent,
          ),
      },
      {
        path: 'sliders/:id/edit',
        canActivate: [writeGuard],
        title: 'Edit slide',
        loadComponent: () =>
          import('./features/content/sliders/slider-form/slider-form.component').then(
            (m) => m.SliderFormComponent,
          ),
      },
      {
        path: 'media',
        title: 'Media',
        loadComponent: () =>
          import('./features/content/media/media-list/media-list.component').then(
            (m) => m.MediaListComponent,
          ),
      },
      {
        path: 'users',
        title: 'Users',
        loadComponent: () =>
          import('./features/people/users/user-list/user-list.component').then(
            (m) => m.UserListComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
