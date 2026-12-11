import React from 'react'
import { Layout, Menu, Tag, Drawer, Input, Empty, theme } from 'antd'
import {
  CodeOutlined,
  SwapOutlined,
  KeyOutlined,
  ClockCircleOutlined,
  LinkOutlined,
  SendOutlined,
  ApartmentOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import type { ToolId, ToolMetadata } from '@/types/tools'
import { toolsRegistry } from '@/tools/registry'

const { Sider } = Layout

const ICON_MAP: Record<string, React.ReactNode> = {
  CodeOutlined: <CodeOutlined />,
  SwapOutlined: <SwapOutlined />,
  KeyOutlined: <KeyOutlined />,
  ClockCircleOutlined: <ClockCircleOutlined />,
  LinkOutlined: <LinkOutlined />,
  SendOutlined: <SendOutlined />,
  ApartmentOutlined: <ApartmentOutlined />,
  SearchOutlined: <SearchOutlined />,
}

interface AppSidebarProps {
  selectedToolId: ToolId
  onSelectTool: (id: ToolId) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  collapsed: boolean
  onCollapse: (collapsed: boolean) => void
  isDarkMode: boolean
  isMobile: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

const buildGroupItems = (
  label: string,
  tools: ToolMetadata[],
  color: string,
  collapsed: boolean
) => {
  if (tools.length === 0) return []
  return [
    {
      type: 'group' as const,
      label,
      children: tools.map((tool) => ({
        key: tool.id,
        icon: ICON_MAP[tool.icon],
        label: (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span>{tool.shortName}</span>
            {tool.badge && !collapsed && (
              <Tag
                color={color}
                bordered={false}
                style={{ margin: 0, fontSize: 10, padding: '0 5px', lineHeight: '16px', borderRadius: 4 }}
              >
                {tool.code}
              </Tag>
            )}
          </div>
        ),
      })),
    },
  ]
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  selectedToolId,
  onSelectTool,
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

  const filteredTools = toolsRegistry.filter((t) => {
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
  const showBadges = isMobile ? false : collapsed
  const menuItems = [
    ...buildGroupItems('DATA UTILITIES', dataTools, 'blue', showBadges),
    ...buildGroupItems('REST & APIS', apiTools, 'purple', showBadges),
  ]

  const menuContent =
    menuItems.length > 0 ? (
      <Menu
        mode="inline"
        theme={isDarkMode ? 'dark' : 'light'}
        selectedKeys={[selectedToolId]}
        onClick={({ key }) => {
          onSelectTool(key as ToolId)
          if (isMobile) onCloseMobile()
        }}
        items={menuItems}
        style={{ borderRight: 0, background: 'transparent' }}
      />
    ) : (
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No matching tools" style={{ marginTop: 32 }} />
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
        <div style={{ padding: '0 16px 12px' }}>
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
      className="app-sidebar"
      theme={isDarkMode ? 'dark' : 'light'}
      style={{ background: token.colorBgContainer }}
    >
      <div style={{ height: '100%', overflowY: 'auto', paddingTop: 4 }}>{menuContent}</div>
    </Sider>
  )
}
