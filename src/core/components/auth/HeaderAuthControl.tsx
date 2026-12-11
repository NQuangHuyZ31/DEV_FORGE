import React from 'react'
import { Avatar, Button, Dropdown, Space } from 'antd'
import { LoginOutlined, LogoutOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons'
import type { AuthUser } from '@/core/types/auth'

export interface HeaderAuthControlProps {
  user: AuthUser | null
  compact?: boolean
  onOpenLogin: () => void
  onOpenTwoFactor: () => void
  onLogout: () => void
}

export const HeaderAuthControl: React.FC<HeaderAuthControlProps> = ({
  user,
  compact = false,
  onOpenLogin,
  onOpenTwoFactor,
  onLogout,
}) => {
  if (!user) {
    return (
      <Button type="primary" size="small" icon={<LoginOutlined />} onClick={onOpenLogin}>
        Sign In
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
                  label: user.two_factor_enabled ? 'Manage 2FA' : 'Enable 2FA',
                  onClick: onOpenTwoFactor,
                },
              ]
            : []),
          { key: 'logout', icon: <LogoutOutlined />, label: 'Sign Out', danger: true, onClick: onLogout },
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
