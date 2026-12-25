import React from 'react'
import { Layout, Menu, Drawer, Input, Empty, theme } from 'antd'
import { HomeOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/core/hooks/useAuth'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import { buildSidebarBlocks } from './sidebarConfig'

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
  onCloseMobile: () => void
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  tools,
  selectedToolId,
  activePath,
  onSelectTool,
  onSelectPath,
  searchQuery,
  onSearchChange,
  collapsed,
  onCollapse,
  isDarkMode,
  isMobile,
  mobileOpen,
  onCloseMobile,
}) => {
  const { token } = theme.useToken()
  const { t } = useTranslation()
  const { user } = useAuth()

  const filteredTools = tools.filter((tool) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    const localized = t(`tools.${tool.id}`, { defaultValue: tool.shortName }).toLowerCase()
    return (
      tool.name.toLowerCase().includes(q) ||
      localized.includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.tags.some((tag) => tag.toLowerCase().includes(q))
    )
  })

  const hideBadges = isMobile ? false : collapsed
  const sidebarBlocks = buildSidebarBlocks(filteredTools, hideBadges, t, Boolean(user))

  const activeTool = selectedToolId ? tools.find((t) => t.id === selectedToolId) : undefined
  const selectedKey =
    activePath === '/'
      ? '/'
      : activeTool?.children?.some((sub) => sub.path === activePath)
        ? activePath
        : selectedToolId ?? ''

  const homeMenu = (
    <div
      className={
        hideBadges
          ? 'border-b border-slate-200/70 dark:border-gray-800/70 pb-1.5'
          : 'rounded-xl border border-slate-200/80 dark:border-gray-800/80 bg-slate-50/70 dark:bg-white/[0.02] p-1'
      }
    >
      <Menu
        mode="inline"
        theme={isDarkMode ? 'dark' : 'light'}
        selectedKeys={activePath === '/' ? ['/'] : []}
        onClick={() => {
          onSelectPath('/')
          if (isMobile) onCloseMobile()
        }}
        items={[{ key: '/', icon: <HomeOutlined />, label: t('layout.home') }]}
        className="!border-r-0 !bg-transparent"
      />
    </div>
  )

  const menuContent =
    sidebarBlocks.length > 0 ? (
      <div className={hideBadges ? 'flex flex-col gap-2 px-1.5 py-2' : 'flex flex-col gap-2.5 px-2.5 py-2'}>
        {!searchQuery.trim() && homeMenu}
        {sidebarBlocks.map((block) => (
          <div
            key={block.category}
            className={
              hideBadges
                ? 'border-b border-slate-200/70 dark:border-gray-800/70 pb-1.5 last:border-b-0'
                : 'rounded-xl border border-slate-200/80 dark:border-gray-800/80 bg-slate-50/70 dark:bg-white/[0.02] p-1'
            }
          >
            <Menu
              mode="inline"
              theme={isDarkMode ? 'dark' : 'light'}
              selectedKeys={[selectedKey]}
              onClick={({ key }) => {
                if (key.startsWith('/')) {
                  onSelectPath(key)
                } else {
                  onSelectTool(key as ToolId)
                }
                if (isMobile) onCloseMobile()
              }}
              items={block.items}
              className="!border-r-0 !bg-transparent"
            />
          </div>
        ))}
      </div>
    ) : (
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('layout.noTools')} className="mt-8" />
    )

  if (isMobile) {
    return (
      <Drawer
        title={t('layout.drawerTitle')}
        placement="left"
        open={mobileOpen}
        onClose={onCloseMobile}
        size="default"
        styles={{ body: { padding: '12px 0' } }}
      >
        <div className="px-4 pb-3">
          <Input
            prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
            placeholder="Search tools..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            allowClear
          />
        </div>
        {menuContent}
      </Drawer>
    )
  }

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      breakpoint="lg"
      width={256}
      className="app-sidebar !sticky top-16 h-[calc(100vh-64px)] self-start overflow-hidden border-r border-slate-200 dark:border-gray-800"
      theme={isDarkMode ? 'dark' : 'light'}
      style={{ background: token.colorBgContainer }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pt-1">{menuContent}</div>
    </Sider>
  )
}
