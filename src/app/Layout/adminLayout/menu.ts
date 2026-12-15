import { IconName } from '../../shared/icon/icon.component';

// One entry of the sidebar: a link, or a group that opens to show its links.
export interface MenuLink {
  label: string;
  icon: IconName;
  path: string;
}

export interface MenuGroup {
  label: string;
  icon: IconName;
  children: { label: string; path: string }[];
}

export type MenuItem = MenuLink | MenuGroup;

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

export function isGroup(item: MenuItem): item is MenuGroup {
  return 'children' in item;
}

// The pages follow the backend's /api/admin/** resources
export const MENU: MenuSection[] = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', icon: 'home', path: '/dashboard' }],
  },
  {
    title: 'Shop',
    items: [
      {
        label: 'Catalog',
        icon: 'products',
        children: [
          { label: 'Products', path: '/products' },
          { label: 'Add product', path: '/products/new' },
          { label: 'Categories', path: '/categories' },
          { label: 'Attributes', path: '/attributes' },
          { label: 'Units', path: '/units' },
          { label: 'Tags', path: '/tags' },
        ],
      },
      {
        label: 'Sales',
        icon: 'orders',
        children: [
          { label: 'Orders', path: '/orders' },
          { label: 'Shipping methods', path: '/shipping-methods' },
        ],
      },
      { label: 'Coupons', icon: 'ticket', path: '/coupons' },
      { label: 'Reviews', icon: 'star', path: '/reviews' },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'Sliders', icon: 'image', path: '/sliders' },
      { label: 'Media', icon: 'folder', path: '/media' },
    ],
  },
  {
    title: 'People',
    items: [{ label: 'Users', icon: 'customers', path: '/users' }],
  },
];
