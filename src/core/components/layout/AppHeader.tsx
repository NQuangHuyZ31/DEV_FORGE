import React, { useEffect, useRef } from 'react'
import { Layout, Input, Space, Tag, Button, Tooltip, theme, type InputRef } from 'antd'
import {
  CodeOutlined,
  SearchOutlined,
  BulbOutlined,
  BulbFilled,
  SafetyCertificateOutlined,
  MenuOutlined,
} from '@ant-design/icons'
import { HeaderAuthControl } from '@/core/components/auth/HeaderAuthControl'
import type { AuthUser } from '@/core/types/auth'

const { Header } = Layout

interface AppHeaderProps {
  searchQuery: string
  onSearchChange: (q: string) => void
  isDarkMode: boolean
  onToggleTheme: () => void
  onOpenCorsGuide: () => void
  isMobile: boolean
  onOpenMobileMenu: () => void
  user: AuthUser | null
  authLoading?: boolean
  onOpenLogin: () => void
  onOpenTwoFactor: () => void
  onLogout: () => void
  effectsControl?: React.ReactNode
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  searchQuery,
  onSearchChange,
  isDarkMode,
  onToggleTheme,
  onOpenCorsGuide,
  isMobile,
  onOpenMobileMenu,
  user,
  authLoading = false,
  onOpenLogin,
  onOpenTwoFactor,
  onLogout,
  effectsControl,
}) => {
  const { token } = theme.useToken()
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
    <Header className="!sticky top-0 z-100 !flex items-center justify-between gap-3 !h-16 !px-3 md:!px-6 !leading-normal border-b border-slate-200 dark:border-gray-800 !bg-white/95 dark:!bg-[#111827]/90 backdrop-blur-md">
      <div className="flex items-center gap-2.5 leading-normal min-w-0">
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          />
        )}
        <Space align="center" size="small">
          <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#1677ff] to-[#722ed1] flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
            <CodeOutlined className="text-xl !text-white" />
          </div>
          <div className="flex flex-col justify-center leading-normal min-w-0">
            <div className="flex items-center gap-2 leading-none">
              <span className="text-lg font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
                DevForge
              </span>
              <Tag
                color="blue"
                bordered={false}
                className="!text-[11px] !px-1.5 !font-semibold !m-0 !leading-[18px]"
              >
                v1.3
              </Tag>
            </div>
            <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 whitespace-nowrap">
              Developer Utilities & API Cockpit
            </div>
          </div>
        </Space>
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
          placeholder="Search tools (json, base64, uuid, api, regex)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          allowClear
          className="!rounded-full"
        />
      </div>

      <div className="flex items-center leading-normal shrink-0">
        <Space size={isMobile ? 'small' : 'middle'}>
          <Tooltip title="CORS & Network Guide">
            <Button
              type="text"
              icon={<SafetyCertificateOutlined />}
              onClick={onOpenCorsGuide}
              aria-label="CORS Guide"
            >
              {!isMobile && 'CORS Guide'}
            </Button>
          </Tooltip>

          <Tooltip title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
            <Button
              type="text"
              icon={isDarkMode ? <BulbFilled style={{ color: '#fadb14' }} /> : <BulbOutlined />}
              onClick={onToggleTheme}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            />
          </Tooltip>

          {effectsControl}

          <HeaderAuthControl
            user={user}
            loading={authLoading}
            compact={isMobile}
            onOpenLogin={onOpenLogin}
            onOpenTwoFactor={onOpenTwoFactor}
            onLogout={onLogout}
          />
        </Space>
      </div>
    </Header>
  )
}
