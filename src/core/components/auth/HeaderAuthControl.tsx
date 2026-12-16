import React from 'react'
import { Avatar, Button, Dropdown, Space, Spin } from 'antd'
import { LoginOutlined, LogoutOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '@/core/types/auth'

export interface HeaderAuthControlProps {
  user: AuthUser | null
  loading?: boolean
  compact?: boolean
  onOpenLogin: () => void
  onOpenTwoFactor: () => void
  onLogout: () => void
}

export const HeaderAuthControl: React.FC<HeaderAuthControlProps> = ({
  user,
  loading = false,
  compact = false,
  onOpenLogin,
  onOpenTwoFactor,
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
