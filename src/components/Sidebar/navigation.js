import {
  BadgeDollarSign,
  CreditCard,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  ListVideo,
  MonitorSmartphone,
  Package,
  ReceiptText,
  ScanSearch,
  Settings,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'

// Single source of truth for the sidebar, page titles and breadcrumbs.
// Groups follow the SERVO panel layout (Main / Devices / Activation /
// Resellers / Settings). Every route that existed before is still reachable.
export const NAV = [
  {
    section: 'Main',
    items: [
      { label: 'Dashboard', to: '/layout', icon: LayoutDashboard, match: (path) => path === '/layout' || path === '/layout/' },
    ],
  },
  {
    section: 'Devices',
    items: [
      {
        label: 'All devices',
        to: '/layout/customer?tab=devices',
        icon: MonitorSmartphone,
        alertIds: ['expiring', 'expired'],
        match: (path, params) => path === '/layout/customer' && params.get('tab') === 'devices',
      },
      {
        label: 'Check device info',
        to: '/layout/device-lookup',
        icon: ScanSearch,
        match: (path) => path === '/layout/device-lookup',
      },
      {
        label: 'Subscriptions',
        to: '/layout/customer?tab=transactions',
        icon: ReceiptText,
        match: (path, params) => path === '/layout/customer' && params.get('tab') !== 'devices',
      },
      { label: 'Online payments', to: '/layout/payments', icon: Wallet, match: (path) => path === '/layout/payments' },
    ],
  },
  {
    section: 'Activation',
    items: [
      {
        label: 'Activation codes',
        to: '/layout/codes',
        icon: KeyRound,
        match: (path, params) => path === '/layout/codes' && params.get('new') !== '1',
      },
      {
        label: 'Generate codes',
        to: '/layout/codes?new=1',
        icon: BadgeDollarSign,
        match: (path, params) => path === '/layout/codes' && params.get('new') === '1',
      },
      { label: 'Playlists', to: '/layout/playlists', icon: ListVideo, match: (path) => path === '/layout/playlists' },
    ],
  },
  {
    section: 'Resellers',
    items: [
      {
        label: 'Reseller list',
        to: '/layout/reseller',
        icon: Users,
        match: (path, params) => path.startsWith('/layout/reseller') && params.get('new') !== '1',
      },
      {
        label: 'Add reseller',
        to: '/layout/reseller?new=1',
        icon: UserPlus,
        match: (path, params) => path === '/layout/reseller' && params.get('new') === '1',
      },
      { label: 'Credit history', to: '/layout/credits', icon: History, match: (path) => path === '/layout/credits' },
    ],
  },
  {
    section: 'Settings',
    items: [
      {
        label: 'Pricing & payments',
        to: '/layout/activation',
        icon: CreditCard,
        alertIds: ['payment-keys', 'price'],
        match: (path) => path === '/layout/activation',
      },
      { label: 'Credit packages', to: '/layout/packages', icon: Package, match: (path) => path === '/layout/packages' },
      { label: 'Website & app content', to: '/layout/editContent', icon: FileText, match: (path) => path === '/layout/editContent' },
      { label: 'Account & admins', to: '/layout/setting', icon: Settings, match: (path) => path === '/layout/setting' },
    ],
  },
]

/** Section + title (+ optional parent link) for the current location. */
export function getPageMeta(pathname, params) {
  if (pathname.startsWith('/layout/reseller/')) {
    return { section: 'Resellers', parent: { label: 'Reseller list', to: '/layout/reseller' }, title: 'Reseller details' }
  }
  if (pathname === '/layout/providerCustomer') return { section: 'Devices', title: 'Provider customers' }
  for (const group of NAV) {
    const item = group.items.find((i) => i.match(pathname, params))
    if (item) return { section: group.section, title: item.label }
  }
  return { section: '', title: 'SERVO' }
}
