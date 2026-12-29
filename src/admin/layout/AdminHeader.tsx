import React from 'react'
import { Button, Layout, Space, Tag, Tooltip, Typography, theme } from 'antd'
import {
  ArrowLeftOutlined,
  BulbFilled,
  BulbOutlined,
  MenuOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { HeaderAuthControl } from '@/core/components/auth/HeaderAuthControl'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'
import type { AuthUser } from '@/core/types/auth'

const { Header } = Layout
const { Text } = Typography

interface AdminHeaderProps {
  user: AuthUser
  isDarkMode: boolean
  isMobile: boolean
  loading: boolean
  onToggleTheme: () => void
  onOpenMobileMenu: () => void
  onRefresh: () => void
  onBackToApp: () => void
  onOpenTwoFactor: () => void
  onOpenChangePassword: () => void
  onOpenMaintenance: () => void
  onLogout: () => void
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  user,
  isDarkMode,
  isMobile,
  loading,
  onToggleTheme,
  onOpenMobileMenu,
  onRefresh,
  onBackToApp,
  onOpenTwoFactor,
  onOpenChangePassword,
  onOpenMaintenance,
  onLogout,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()

  return (
    <Header
      className="!sticky top-0 z-100 !flex items-center justify-between gap-2 !h-16 !px-3 md:!px-6 border-b backdrop-blur-md"
      style={{ backgroundColor: token.colorBgContainer, borderColor: token.colorBorderSecondary }}
    >
      <Space size="small" className="min-w-0">
        {isMobile && <Button type="text" icon={<MenuOutlined />} onClick={onOpenMobileMenu} aria-label={t('layout.openMenu')} />}
        <SafetyCertificateOutlined style={{ color: token.colorPrimary, fontSize: 18 }} />
        <Text strong className="text-base truncate">{t('admin.pageTitle')}</Text>
        {!isMobile && <Tag color="red" className="!m-0">ADMIN</Tag>}
      </Space>

      <Space size={isMobile ? 4 : 'small'}>
        <Button size="small" icon={<ReloadOutlined />} loading={loading} onClick={onRefresh}>
          {!isMobile && t('admin.refresh')}
        </Button>
        <Button size="small" icon={<ArrowLeftOutlined />} onClick={onBackToApp}>
          {!isMobile && t('admin.backToApp')}
        </Button>
        {!isMobile && <LanguageSwitcher />}
        <Tooltip title={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}>
          <Button
            type="text"
            icon={isDarkMode ? <BulbFilled style={{ color: '#fadb14' }} /> : <BulbOutlined />}
            onClick={onToggleTheme}
            aria-label={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}
          />
        </Tooltip>
        <HeaderAuthControl
          user={user}
          compact={isMobile}
          onOpenLogin={onBackToApp}
          onOpenTwoFactor={onOpenTwoFactor}
          onOpenChangePassword={onOpenChangePassword}
          onOpenMaintenance={onOpenMaintenance}
          onLogout={onLogout}
        />
      </Space>
    </Header>
  )
}
