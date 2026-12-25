import React from 'react'
import { Tag, Tooltip } from 'antd'
import {
  CodeOutlined, SwapOutlined, KeyOutlined, ClockCircleOutlined, LinkOutlined,
  SendOutlined, ApartmentOutlined, SearchOutlined, CloudServerOutlined, FileTextOutlined,
  DatabaseOutlined, PictureOutlined, VideoCameraOutlined, SafetyCertificateOutlined,
  GithubOutlined, CloudOutlined, RocketOutlined, BellOutlined, RobotOutlined,
  LockOutlined, PushpinOutlined, PushpinFilled,
} from '@ant-design/icons'
import type { ToolCategory, ToolId, ToolMetadata } from '@/core/types/tools'

export const SIDEBAR_ICON_MAP: Record<string, React.ReactNode> = {
  CodeOutlined: <CodeOutlined />,
  SwapOutlined: <SwapOutlined />,
  KeyOutlined: <KeyOutlined />,
  ClockCircleOutlined: <ClockCircleOutlined />,
  LinkOutlined: <LinkOutlined />,
  SendOutlined: <SendOutlined />,
  ApartmentOutlined: <ApartmentOutlined />,
  SearchOutlined: <SearchOutlined />,
  CloudServerOutlined: <CloudServerOutlined />,
  FileTextOutlined: <FileTextOutlined />,
  DatabaseOutlined: <DatabaseOutlined />,
  PictureOutlined: <PictureOutlined />,
  VideoCameraOutlined: <VideoCameraOutlined />,
  SafetyCertificateOutlined: <SafetyCertificateOutlined />,
  GithubOutlined: <GithubOutlined />,
  CloudOutlined: <CloudOutlined />,
  RocketOutlined: <RocketOutlined />,
  BellOutlined: <BellOutlined />,
  RobotOutlined: <RobotOutlined />,
}

export const SIDEBAR_CATEGORY_BLOCKS: ReadonlyArray<{ category: ToolCategory; label: string; color: string }> = [
  { category: 'data', label: 'DATA & ENCODING', color: 'blue' },
  { category: 'generators', label: 'GENERATORS & TESTING', color: 'geekblue' },
  { category: 'api', label: 'REST & APIS', color: 'purple' },
  { category: 'devops', label: 'DEVOPS & INFRA', color: 'cyan' },
  { category: 'integrations', label: 'INTEGRATIONS', color: 'magenta' },
  { category: 'workspace', label: 'MEDIA & NOTES', color: 'green' },
]

export interface SidebarGroupOptions {
  pinnedIds?: ToolId[]
  onTogglePin?: (id: ToolId) => void
  showGroupHeader?: boolean
}

const HIGHLIGHT_BADGES = new Set(['Beta'])

export const buildSidebarGroupItems = (
  label: string,
  tools: ToolMetadata[],
  color: string,
  collapsed: boolean,
  translate?: (key: string, opts: { defaultValue: string }) => string,
  isAuthenticated = false,
  options: SidebarGroupOptions = {},
) => {
  if (tools.length === 0) return []
  const { pinnedIds = [], onTogglePin, showGroupHeader = true } = options
  const authHint = translate ? translate('layout.authRequiredHint', { defaultValue: 'Sign in required' }) : 'Sign in required'
  const pinLabel = translate ? translate('layout.pinTool', { defaultValue: 'Pin tool' }) : 'Pin tool'
  const unpinLabel = translate ? translate('layout.unpinTool', { defaultValue: 'Unpin tool' }) : 'Unpin tool'

  const items = tools.map((tool) => {
    const displayName = translate ? translate(`tools.${tool.id}`, { defaultValue: tool.shortName }) : tool.shortName
    const showBadge = Boolean(tool.badge && HIGHLIGHT_BADGES.has(tool.badge) && !collapsed)
    const showLock = Boolean(tool.requiresAuth && !isAuthenticated && !collapsed)
    const isPinned = pinnedIds.includes(tool.id)

    const hasChildren = Boolean(tool.children?.length)
    const labelNode = (
      <div className={`group flex justify-between items-center gap-1.5 min-w-0 ${hasChildren ? 'pr-0' : 'pr-[18px]'}`}>
        <span className="truncate">{displayName}</span>
        <span className="flex items-center gap-1 shrink-0">
          {showLock && (
            <Tooltip title={authHint}>
              <LockOutlined className="text-[11px] opacity-55" aria-label={authHint} />
            </Tooltip>
          )}
          {showBadge && (
            <Tag color={color} variant="filled" className="!m-0 !text-[10px] !px-1.5 !leading-4 !rounded">
              {tool.badge}
            </Tag>
          )}
          {onTogglePin && !collapsed && (
            <span
              role="button"
              tabIndex={0}
              aria-label={isPinned ? unpinLabel : pinLabel}
              onClick={(e) => {
                e.stopPropagation()
                onTogglePin(tool.id)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onTogglePin(tool.id)
                }
              }}
              className={`inline-flex items-center justify-center w-4 h-4 leading-none ${
                isPinned
                  ? 'text-blue-500 opacity-90 hover:opacity-100'
                  : 'opacity-50 md:opacity-0 md:group-hover:opacity-70 hover:!opacity-100 text-slate-400'
              }`}
            >
              {isPinned ? <PushpinFilled className="text-[11px]" /> : <PushpinOutlined className="text-[11px]" />}
            </span>
          )}
        </span>
      </div>
    )

    if (tool.children?.length) {
      const visibleChildren = tool.children.filter((sub) => !sub.requiresAuth || isAuthenticated)
      return {
        key: tool.id,
        icon: SIDEBAR_ICON_MAP[tool.icon],
        label: labelNode,
        children: visibleChildren.map((sub) => ({
          key: sub.path,
          label: translate ? translate(`submenus.${tool.id}.${sub.key}`, { defaultValue: sub.label }) : sub.label,
        })),
      }
    }

    return { key: tool.id, icon: SIDEBAR_ICON_MAP[tool.icon], label: labelNode }
  })

  if (!showGroupHeader) return items
  return [{ type: 'group' as const, label, children: items }]
}

export const buildSidebarBlocks = (
  tools: ToolMetadata[],
  collapsed: boolean,
  translate?: (key: string, opts: { defaultValue: string }) => string,
  isAuthenticated = false,
  options: Omit<SidebarGroupOptions, 'showGroupHeader'> = {},
) =>
  SIDEBAR_CATEGORY_BLOCKS.flatMap((block) => {
    const groupTools = tools.filter((t) => t.category === block.category)
    if (groupTools.length === 0) return []
    const groupLabel = translate
      ? translate(`layout.groups.${block.category}`, { defaultValue: block.label })
      : block.label
    return [
      {
        category: block.category,
        label: groupLabel,
        items: buildSidebarGroupItems(groupLabel, groupTools, block.color, collapsed, translate, isAuthenticated, {
          ...options,
          showGroupHeader: collapsed,
        }),
      },
    ]
  })
