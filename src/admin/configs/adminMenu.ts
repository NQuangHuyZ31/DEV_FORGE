export interface AdminNavItem {
  key: string
  path: string
  labelKey: string
  iconName: 'dashboard' | 'tickets' | 'audit' | 'users' | 'settings'
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { key: '/admin', path: '/admin', labelKey: 'admin.tabOverview', iconName: 'dashboard' },
  { key: '/admin/tickets', path: '/admin/tickets', labelKey: 'admin.tabTickets', iconName: 'tickets' },
  { key: '/admin/audit', path: '/admin/audit', labelKey: 'admin.auditLogsTitle', iconName: 'audit' },
  { key: '/admin/users', path: '/admin/users', labelKey: 'admin.usersTitle', iconName: 'users' },
  { key: '/admin/settings', path: '/admin/settings', labelKey: 'admin.tabSettings', iconName: 'settings' },
]
