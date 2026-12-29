import React from 'react'
import { Drawer, Layout, Menu, theme } from 'antd'
import {
  ArrowLeftOutlined,
  BarChartOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ADMIN_NAV_ITEMS, type AdminNavItem } from '../configs/adminMenu'

const { Sider } = Layout

function renderNavIcon(name: AdminNavItem['iconName']) {
  switch (name) {
    case 'dashboard':
      return <BarChartOutlined />
    case 'tickets':
      return <MessageOutlined />
    case 'audit':
      return <SafetyCertificateOutlined />
    case 'users':
      return <UserOutlined />
    case 'settings':
      return <SettingOutlined />
  }
}

interface AdminSidebarProps {
  activePath: string
  openTicketsCount: number
  collapsed: boolean
  isMobile: boolean
  mobileOpen: boolean
  onCollapse: (collapsed: boolean) => void
  onCloseMobile: () => void
  onNavigate: (path: string) => void
  mobileControls?: React.ReactNode
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activePath,
  openTicketsCount,
  collapsed,
  isMobile,
  mobileOpen,
  onCollapse,
  onCloseMobile,
  onNavigate,
  mobileControls,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()

  const menuItems = [
    ...ADMIN_NAV_ITEMS.map((item) => ({
      key: item.key,
      icon: renderNavIcon(item.iconName),
      label:
        item.key === '/admin/tickets' && openTicketsCount > 0
          ? `${t(item.labelKey)} (${openTicketsCount})`
          : t(item.labelKey),
    })),
    { type: 'divider' as const },
    { key: '/', icon: <ArrowLeftOutlined />, label: t('admin.backToApp') },
  ]

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[activePath]}
      items={menuItems}
      style={{ borderInlineEnd: 0, background: 'transparent' }}
      onClick={({ key }) => {
        onNavigate(key)
        if (isMobile) onCloseMobile()
      }}
    />
  )

  if (isMobile) {
    return (
      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={onCloseMobile}
        title={t('admin.pageTitle')}
        size="default"
        styles={{ body: { padding: 8 } }}
      >
        {menu}
        {mobileControls && <div className="p-3 mt-2 border-t" style={{ borderColor: token.colorBorderSecondary }}>{mobileControls}</div>}
      </Drawer>
    )
  }

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      width={240}
      style={{
        background: token.colorBgContainer,
        borderInlineEnd: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <div className="py-3">{menu}</div>
    </Sider>
  )
}
