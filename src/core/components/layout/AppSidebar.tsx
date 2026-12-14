import React from 'react'
import { Layout, Menu, Drawer, Input, Empty, theme } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import { buildSidebarGroupItems } from './sidebarConfig'

const { Sider } = Layout

interface AppSidebarProps {
  tools: ToolMetadata[]
  selectedToolId: ToolId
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

  const filteredTools = tools.filter((t) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q))
    )
  })

  const dataTools = filteredTools.filter((t) => t.category === 'data')
  const apiTools = filteredTools.filter((t) => t.category === 'api')
  const devopsTools = filteredTools.filter((t) => t.category === 'devops')
  const hideBadges = isMobile ? false : collapsed
  const menuItems = [
    ...buildSidebarGroupItems('DATA UTILITIES', dataTools, 'blue', hideBadges),
    ...buildSidebarGroupItems('REST & APIS', apiTools, 'purple', hideBadges),
    ...buildSidebarGroupItems('DEVOPS & CLI', devopsTools, 'cyan', hideBadges),
  ]

  const activeTool = tools.find((t) => t.id === selectedToolId)
  const selectedKey = activeTool?.children?.some((sub) => sub.path === activePath)
    ? activePath
    : selectedToolId

  const menuContent =
    menuItems.length > 0 ? (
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
        items={menuItems}
        className="!border-r-0 !bg-transparent"
      />
    ) : (
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matching tools" className="mt-8" />
    )

  if (isMobile) {
    return (
      <Drawer
        title="DevForge Tools"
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
      width={240}
      className="app-sidebar !sticky top-16 h-[calc(100vh-64px)] self-start overflow-hidden border-r border-slate-200 dark:border-gray-800"
      theme={isDarkMode ? 'dark' : 'light'}
      style={{ background: token.colorBgContainer }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pt-1">{menuContent}</div>
    </Sider>
  )
}
