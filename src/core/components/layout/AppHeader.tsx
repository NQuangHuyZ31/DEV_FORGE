import React, { useEffect, useRef } from 'react'
import { Layout, Input, Space, Button, Tooltip, theme, type InputRef } from 'antd'
import {
  SearchOutlined,
  BulbOutlined,
  BulbFilled,
  MenuOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import { HeaderAuthControl } from '@/core/components/auth/HeaderAuthControl'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '@/core/types/auth'
import { AppBrand } from './AppBrand'

const { Header } = Layout

interface AppHeaderProps {
  searchQuery: string
  onSearchChange: (q: string) => void
  isDarkMode: boolean
  onToggleTheme: () => void
  isMobile: boolean
  onOpenMobileMenu: () => void
  onOpenMobileSearch?: () => void
  user: AuthUser | null
  authLoading?: boolean
  onOpenLogin: () => void
  onOpenTwoFactor: () => void
  onOpenChangePassword: () => void
  onOpenMaintenance?: () => void
  onOpenAdmin?: () => void
  onOpenFeedback?: () => void
  onLogout: () => void
  effectsControl?: React.ReactNode
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  searchQuery,
  onSearchChange,
  isDarkMode,
  onToggleTheme,
  isMobile,
  onOpenMobileMenu,
  onOpenMobileSearch,
  user,
  authLoading = false,
  onOpenLogin,
  onOpenTwoFactor,
  onOpenChangePassword,
  onOpenMaintenance,
  onOpenAdmin,
  onOpenFeedback,
  onLogout,
  effectsControl,
}) => {
  const { token } = theme.useToken()
  const { t } = useTranslation()
  const searchInputRef = useRef<InputRef>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <Header className="!sticky top-0 z-100 !flex items-center justify-between gap-2 sm:gap-3 !h-16 !px-2.5 sm:!px-3 md:!px-6 !leading-normal border-b border-slate-200 dark:border-gray-800 !bg-white/95 dark:!bg-[#111827]/90 backdrop-blur-md">
      <div className="flex items-center gap-1.5 sm:gap-2.5 leading-normal min-w-0">
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={onOpenMobileMenu}
            aria-label={t('layout.openMenu')}
          />
        )}
        <AppBrand />
      </div>

      <div className="hidden md:block flex-1 max-w-[480px] mx-4 leading-normal">
        <Input
          ref={searchInputRef}
          prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
          suffix={
            !searchQuery ? (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-gray-700 rounded px-1.5 py-0.5 leading-tight select-none">
                Ctrl K
              </span>
            ) : undefined
          }
          placeholder={t('layout.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          allowClear
          className="!rounded-full"
        />
      </div>

      <div className="flex items-center leading-normal shrink-0">
        <Space size={isMobile ? 4 : 'middle'}>
          {isMobile && onOpenMobileSearch && (
            <Button
              type="text"
              icon={<SearchOutlined />}
              onClick={onOpenMobileSearch}
              aria-label={t('layout.searchShort')}
            />
          )}
          {!isMobile && <LanguageSwitcher />}
          <Tooltip title={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}>
            <Button
              type="text"
              icon={isDarkMode ? <BulbFilled style={{ color: '#fadb14' }} /> : <BulbOutlined />}
              onClick={onToggleTheme}
              aria-label={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}
            />
          </Tooltip>

          {!isMobile && effectsControl}

          {onOpenFeedback && (
            <Tooltip title={t('feedback.headerTooltip')}>
              <Button
                type="text"
                icon={<QuestionCircleOutlined />}
                onClick={onOpenFeedback}
                aria-label={t('feedback.headerTooltip')}
              />
            </Tooltip>
          )}

          <HeaderAuthControl
            user={user}
            loading={authLoading}
            compact={isMobile}
            onOpenLogin={onOpenLogin}
            onOpenTwoFactor={onOpenTwoFactor}
            onOpenChangePassword={onOpenChangePassword}
            onOpenMaintenance={onOpenMaintenance}
            onOpenAdmin={onOpenAdmin}
            onLogout={onLogout}
          />
        </Space>
      </div>
    </Header>
  )
}
