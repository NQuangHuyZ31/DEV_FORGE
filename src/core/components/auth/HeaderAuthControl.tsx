import React from 'react'
import { Avatar, Button, Dropdown, Space, Spin } from 'antd'
import { DashboardOutlined, KeyOutlined, LoginOutlined, LogoutOutlined, SafetyOutlined, ToolOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '@/core/types/auth'

export interface HeaderAuthControlProps {
  user: AuthUser | null
  loading?: boolean
  compact?: boolean
  onOpenLogin: () => void
  onOpenTwoFactor: () => void
  onOpenChangePassword: () => void
  onOpenMaintenance?: () => void
  onOpenAdmin?: () => void
  onLogout: () => void
}

export const HeaderAuthControl: React.FC<HeaderAuthControlProps> = ({
  user,
  loading = false,
  compact = false,
  onOpenLogin,
  onOpenTwoFactor,
  onOpenChangePassword,
  onOpenMaintenance,
  onOpenAdmin,
  onLogout,
}) => {
  const { t } = useTranslation()

  if (loading && !user) {
    return <Spin size="small" />
  }

  if (!user) {
    return (
      <Button type="primary" size="small" icon={<LoginOutlined />} onClick={onOpenLogin}>
        {t('auth.signIn')}
      </Button>
    )
  }

  return (
    <Dropdown
      menu={{
        items: [
          ...(user.two_factor_feature_enabled
            ? [
                {
                  key: '2fa',
                  icon: <SafetyOutlined />,
                  label: user.two_factor_enabled ? t('auth.manage2fa') : t('auth.enable2fa'),
                  onClick: onOpenTwoFactor,
                },
              ]
            : []),
          {
            key: 'change-password',
            icon: <KeyOutlined />,
            label: user.has_password === false ? t('auth.setPassword') : t('auth.changePassword'),
            onClick: onOpenChangePassword,
          },
          ...(user.role === 'admin' && onOpenAdmin
            ? [
                {
                  key: 'admin-console',
                  icon: <DashboardOutlined />,
                  label: t('admin.menuItem'),
                  onClick: onOpenAdmin,
                },
              ]
            : []),
          ...(user.role === 'admin' && onOpenMaintenance
            ? [
                {
                  key: 'maintenance',
                  icon: <ToolOutlined />,
                  label: t('maintenance.menuItem'),
                  onClick: onOpenMaintenance,
                },
              ]
            : []),
          { key: 'logout', icon: <LogoutOutlined />, label: t('auth.signOut'), danger: true, onClick: onLogout },
        ],
      }}
    >
      <Button type="text" style={{ paddingInline: 6 }}>
        <Space size="small">
          <Avatar size="small" src={user.avatar ?? undefined} icon={<UserOutlined />} />
          {!compact && <span>{user.name}</span>}
        </Space>
      </Button>
    </Dropdown>
  )
}
