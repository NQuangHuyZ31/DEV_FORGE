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

const { Header } = Layout

interface AppHeaderProps {
  searchQuery: string
  onSearchChange: (q: string) => void
  isDarkMode: boolean
  onToggleTheme: () => void
  onOpenCorsGuide: () => void
  isMobile: boolean
  onOpenMobileMenu: () => void
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  searchQuery,
  onSearchChange,
  isDarkMode,
  onToggleTheme,
  onOpenCorsGuide,
  isMobile,
  onOpenMobileMenu,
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
    <Header className="app-header">
      <div className="header-left">
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          />
        )}
        <Space align="center" size="small">
          <div className="logo-badge">
            <CodeOutlined style={{ fontSize: 20, color: '#fff' }} />
          </div>
          <div className="brand-text-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, lineHeight: 1 }}>
              <span className="brand-title">DevForge</span>
              <Tag
                color="blue"
                bordered={false}
                style={{ fontSize: 11, padding: '0 6px', fontWeight: 600, margin: 0, lineHeight: '18px' }}
              >
                v1.3
              </Tag>
            </div>
            <div className="brand-subtitle">Developer Utilities & API Cockpit</div>
          </div>
        </Space>
      </div>

      <div className="header-center">
        <Input
          ref={searchInputRef}
          prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
          suffix={!searchQuery ? <span className="search-shortcut-hint">Ctrl K</span> : undefined}
          placeholder="Search tools (json, base64, uuid, api, regex)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          allowClear
          className="search-input"
        />
      </div>

      <div className="header-right">
        <Space size={isMobile ? 'small' : 'middle'}>
          <Tooltip title="CORS & Network Guide">
            <Button
              type="text"
              icon={<SafetyCertificateOutlined />}
              onClick={onOpenCorsGuide}
              className="header-action-btn"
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
              className="theme-toggle-btn"
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            />
          </Tooltip>
        </Space>
      </div>
    </Header>
  )
}
