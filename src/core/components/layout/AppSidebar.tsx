import React, { useEffect, useRef } from 'react'
import { Layout, Menu, Drawer, Input, Empty, theme, type InputRef } from 'antd'
import { HomeOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/core/hooks/useAuth'
import { useSidebarPrefs } from '@/core/hooks/useSidebarPrefs'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import { buildSidebarBlocks, buildSidebarGroupItems } from './sidebarConfig'

const { Sider } = Layout

interface AppSidebarProps {
  tools: ToolMetadata[]
  selectedToolId?: ToolId
  activePath: string
  onSelectTool: (id: ToolId) => void
  onSelectPath: (path: string) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  collapsed: boolean
  onCollapse: (collapsed: boolean) => void
  isDarkMode: boolean
  isMobile: boolean
  mobileOpen: boolean
  focusMobileSearch?: boolean
  onCloseMobile: () => void
  mobileControls?: React.ReactNode
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  tools, selectedToolId, activePath, onSelectTool, onSelectPath,
  searchQuery, onSearchChange, collapsed, onCollapse, isDarkMode,
  isMobile, mobileOpen, focusMobileSearch = false, onCloseMobile, mobileControls,
}) => {
  const { token } = theme.useToken()
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pinnedIds, collapsedGroups, togglePin, toggleGroup } = useSidebarPrefs()
  const mobileSearchRef = useRef<InputRef>(null)

  useEffect(() => {
    if (isMobile && mobileOpen && focusMobileSearch) {
      const timer = window.setTimeout(() => mobileSearchRef.current?.focus(), 120)
      return () => window.clearTimeout(timer)
    }
  }, [isMobile, mobileOpen, focusMobileSearch])

  const hasSearch = Boolean(searchQuery.trim())
  const filteredTools = tools.filter((tool) => {
    if (!hasSearch) return true
    const q = searchQuery.toLowerCase()
    const localized = t(`tools.${tool.id}`, { defaultValue: tool.shortName }).toLowerCase()
    return (
      tool.name.toLowerCase().includes(q) || localized.includes(q) ||
      tool.description.toLowerCase().includes(q) || tool.tags.some((tag) => tag.toLowerCase().includes(q))
    )
  })

  const hideBadges = isMobile ? false : collapsed
  const isAuthenticated = Boolean(user)
  const pinOpts = { pinnedIds, onTogglePin: togglePin }
  const pinnedTools = hideBadges ? [] : filteredTools.filter((tool) => pinnedIds.includes(tool.id))
  const pinnedBlock = pinnedTools.length > 0 ? [{
    category: 'pinned',
    label: t('layout.pinnedGroup'),
    items: buildSidebarGroupItems(t('layout.pinnedGroup'), pinnedTools, 'blue', hideBadges, t, isAuthenticated, {
      ...pinOpts, showGroupHeader: false,
    }),
  }] : []

  const sidebarBlocks = [...pinnedBlock, ...buildSidebarBlocks(filteredTools, hideBadges, t, isAuthenticated, pinOpts)]
  const activeTool = selectedToolId ? tools.find((item) => item.id === selectedToolId) : undefined
  const selectedKey = activePath === '/'
    ? '/'
    : activeTool?.children?.some((sub) => sub.path === activePath)
      ? activePath
      : (selectedToolId ?? '')

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key.startsWith('/')) onSelectPath(key)
    else onSelectTool(key as ToolId)
    if (isMobile) onCloseMobile()
  }

  const menuContent = sidebarBlocks.length > 0 ? (
    <div className={hideBadges ? 'flex flex-col gap-1.5 px-1.5 py-2' : 'flex flex-col gap-2 px-2 py-2'}>
      {!hasSearch && (
        <div className="border-b border-slate-200/60 dark:border-gray-800/60 pb-1.5">
          <Menu
            mode="inline"
            theme={isDarkMode ? 'dark' : 'light'}
            selectedKeys={activePath === '/' ? ['/'] : []}
            onClick={handleMenuClick}
            items={[{ key: '/', icon: <HomeOutlined />, label: t('layout.home') }]}
            className="!border-r-0 !bg-transparent"
          />
        </div>
      )}
      {sidebarBlocks.map((block) => {
        const isGroupCollapsed = !hideBadges && !hasSearch && collapsedGroups.includes(block.category)
        return (
          <div key={block.category} className="border-b border-slate-200/60 dark:border-gray-800/60 pb-1.5 last:border-b-0">
            {!hideBadges && (
              <button
                type="button"
                onClick={() => toggleGroup(block.category)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <span className="truncate">{block.label}</span>
                <RightOutlined className="text-[9px] transition-transform" rotate={isGroupCollapsed ? 0 : 90} />
              </button>
            )}
            {!isGroupCollapsed && (
              <Menu
                mode="inline" theme={isDarkMode ? 'dark' : 'light'} selectedKeys={[selectedKey]}
                onClick={handleMenuClick} items={block.items} className="!border-r-0 !bg-transparent"
              />
            )}
          </div>
        )
      })}
    </div>
  ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('layout.noTools')} className="mt-8" />

  if (isMobile) {
    return (
      <Drawer
        title={t('layout.drawerTitle')} placement="left" open={mobileOpen} onClose={onCloseMobile}
        size="default" styles={{ body: { padding: '12px 0' } }}
      >
        <div className="px-4 pb-3 space-y-2.5 border-b border-slate-200/70 dark:border-gray-800/70">
          <Input
            ref={mobileSearchRef} prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
            placeholder={t('layout.searchShort')} value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} allowClear
          />
          {mobileControls && <div className="flex items-center justify-between gap-2">{mobileControls}</div>}
        </div>
        {menuContent}
      </Drawer>
    )
  }

  return (
    <Sider
      collapsible collapsed={collapsed} onCollapse={onCollapse} breakpoint="lg" width={256}
      className="app-sidebar !sticky top-16 h-[calc(100vh-64px)] self-start overflow-hidden border-r border-slate-200 dark:border-gray-800"
      theme={isDarkMode ? 'dark' : 'light'} style={{ background: token.colorBgContainer }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pt-1">{menuContent}</div>
    </Sider>
  )
}
