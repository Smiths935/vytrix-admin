import { NavGroup } from '@/types';

/**
 * Navigation configuration with RBAC support
 *
 * This configuration is used for both the sidebar navigation and Cmd+K bar.
 * Items are organized into groups, each rendered with a SidebarGroupLabel.
 *
 * RBAC Access Control:
 * Each navigation item can have an `access` property that controls visibility
 * based on permissions, plans, features, roles, and organization context.
 *
 * Examples:
 *
 * 1. Require organization:
 *    access: { requireOrg: true }
 *
 * 2. Require specific permission:
 *    access: { requireOrg: true, permission: 'org:teams:manage' }
 *
 * 3. Require specific plan:
 *    access: { plan: 'pro' }
 *
 * 4. Require specific feature:
 *    access: { feature: 'premium_access' }
 *
 * 5. Require specific role:
 *    access: { role: 'admin' }
 *
 * 6. Multiple conditions (all must be true):
 *    access: { requireOrg: true, permission: 'org:teams:manage', plan: 'pro' }
 *
 * Note: The `visible` function is deprecated but still supported for backward compatibility.
 * Use the `access` property for new items.
 */
export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        title: 'Dashboard',
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        shortcut: ['d', 'd'],
        items: []
      },
      {
        title: 'Users',
        url: '/dashboard/users',
        icon: 'teams',
        shortcut: ['u', 'u'],
        isActive: false,
        access: { permission: 'user.view' },
        items: []
      }
    ]
  },
  {
    label: 'Operations',
    items: [
      {
        title: 'Orders',
        url: '/dashboard/orders',
        icon: 'billing',
        isActive: false,
        access: { permission: 'order.view' },
        items: []
      },
      {
        title: 'Shipments',
        url: '/dashboard/shipments',
        icon: 'share',
        isActive: false,
        access: { permission: 'shipment.manage' },
        items: []
      },
      {
        title: 'Claims',
        url: '/dashboard/claims',
        icon: 'alertCircle',
        isActive: false,
        access: { permission: 'claim.decide' },
        items: []
      },
      {
        title: 'Support',
        url: '/dashboard/tickets',
        icon: 'chat',
        isActive: false,
        access: { permission: 'support.reply' },
        items: []
      },
      {
        title: 'Inspections',
        url: '/dashboard/inspections',
        icon: 'search',
        isActive: false,
        access: { permission: 'shipment.manage' },
        items: []
      },
      {
        title: 'DeliveryNetwork',
        url: '/dashboard/delivery-network',
        icon: 'product',
        isActive: false,
        access: { permission: 'partner.manage' },
        items: []
      },
      {
        title: 'Geography',
        url: '/dashboard/geography',
        icon: 'share',
        isActive: false,
        access: { permission: 'partner.manage' },
        items: []
      }
    ]
  },
  {
    label: 'Money',
    items: [
      {
        title: 'Withdrawals',
        url: '/dashboard/withdrawals',
        icon: 'send',
        isActive: false,
        access: { permission: 'payout.run' },
        items: []
      },
      {
        title: 'Payments',
        url: '/dashboard/payments',
        icon: 'billing',
        isActive: false,
        access: { permission: 'ledger.view' },
        items: []
      },
      {
        title: 'Plans',
        url: '/dashboard/plans',
        icon: 'forms',
        isActive: false,
        access: { permission: 'plan.manage' },
        items: []
      },
      {
        title: 'Ledger',
        url: '/dashboard/ledger',
        icon: 'page',
        isActive: false,
        access: { permission: 'ledger.view' },
        items: []
      },
      {
        title: 'Points',
        url: '/dashboard/points',
        icon: 'sparkles',
        isActive: false,
        access: { permission: 'ledger.view', feature: 'points' },
        items: []
      }
    ]
  },
  {
    label: 'Catalog',
    items: [
      {
        title: 'Products',
        url: '/dashboard/products',
        icon: 'product',
        isActive: false,
        access: { permission: 'catalog.moderate' },
        items: []
      },
      {
        title: 'Categories',
        url: '/dashboard/categories',
        icon: 'forms',
        isActive: false,
        access: { permission: 'catalog.moderate' },
        items: []
      },
      {
        title: 'SpecialSales',
        url: '/dashboard/special-sales',
        icon: 'teams',
        isActive: false,
        access: { permission: 'catalog.moderate' },
        items: []
      },
      {
        title: 'Lives',
        url: '/dashboard/lives',
        icon: 'video',
        isActive: false,
        access: { permission: 'catalog.moderate', feature: 'lives' },
        items: []
      }
    ]
  },
  {
    label: 'Marketing',
    items: [
      {
        title: 'PromoCodes',
        url: '/dashboard/promo-codes',
        icon: 'sparkles',
        isActive: false,
        access: { permission: 'campaign.manage' },
        items: []
      },
      {
        title: 'Campaigns',
        url: '/dashboard/campaigns',
        icon: 'notification',
        isActive: false,
        access: { permission: 'campaign.manage' },
        items: []
      }
    ]
  },
  {
    label: 'Trust',
    items: [
      {
        title: 'Moderation',
        url: '/dashboard/moderation',
        icon: 'alertCircle',
        isActive: false,
        access: { permission: 'catalog.moderate' },
        items: []
      },
      {
        title: 'KYC',
        url: '/dashboard/kyc',
        icon: 'badgeCheck',
        isActive: false,
        access: { permission: 'kyc.review' },
        items: []
      },
      {
        title: 'Applications',
        url: '/dashboard/applications',
        icon: 'forms',
        isActive: false,
        access: { permission: 'application.manage' },
        items: []
      },
      {
        title: 'Shops',
        url: '/dashboard/shops',
        icon: 'product',
        isActive: false,
        access: { permission: 'catalog.moderate' },
        items: []
      },
      {
        title: 'Couriers',
        url: '/dashboard/couriers',
        icon: 'send',
        isActive: false,
        access: { permission: 'courier.manage' },
        items: []
      },
      {
        title: 'Sanctions',
        url: '/dashboard/sanctions',
        icon: 'warning',
        isActive: false,
        access: { permission: 'sanction.apply', feature: 'sanctions' },
        items: []
      }
    ]
  },
  {
    label: 'System',
    items: [
      {
        title: 'Team',
        url: '/dashboard/staff',
        icon: 'employee',
        isActive: false,
        access: { permission: 'staff.manage' },
        items: []
      },
      {
        title: 'Roles',
        url: '/dashboard/roles',
        icon: 'lock',
        isActive: false,
        access: { permission: 'role.manage' },
        items: []
      },
      {
        title: 'Platform settings',
        url: '/dashboard/platform-settings',
        icon: 'settings',
        isActive: false,
        access: { permission: 'setting.manage' },
        items: []
      },
      {
        title: 'Emails',
        url: '/dashboard/emails',
        icon: 'send',
        isActive: false,
        access: { permission: 'setting.manage' },
        items: []
      },
      {
        title: 'Statuses',
        url: '/dashboard/statuses',
        icon: 'badgeCheck',
        isActive: false,
        access: { permission: 'setting.manage' },
        items: []
      },
      {
        title: 'Audit log',
        url: '/dashboard/audit',
        icon: 'page',
        isActive: false,
        access: { permission: 'audit.view' },
        items: []
      }
    ]
  },
  {
    label: '',
    items: [
      {
        title: 'Account',
        url: '#',
        icon: 'account',
        isActive: true,
        items: [
          {
            title: 'My settings',
            url: '/dashboard/settings',
            icon: 'settings',
            shortcut: ['s', 's']
          }
        ]
      }
    ]
  }
];
