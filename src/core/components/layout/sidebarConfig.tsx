import React from 'react'
import { Tag } from 'antd'
import {
  CodeOutlined,
  SwapOutlined,
  KeyOutlined,
  ClockCircleOutlined,
  LinkOutlined,
  SendOutlined,
  ApartmentOutlined,
  SearchOutlined,
  CloudServerOutlined,
  FileTextOutlined,
  DatabaseOutlined,
  PictureOutlined,
  VideoCameraOutlined,
  SafetyCertificateOutlined,
  GithubOutlined,
  CloudOutlined,
  RocketOutlined,
  BellOutlined,
  RobotOutlined,
} from '@ant-design/icons'
import type { ToolCategory, ToolMetadata } from '@/core/types/tools'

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

export const SIDEBAR_CATEGORY_BLOCKS: ReadonlyArray<{
  category: ToolCategory
  label: string
  color: string
}> = [
  { category: 'data', label: 'DATA & ENCODING', color: 'blue' },
  { category: 'generators', label: 'GENERATORS & TESTING', color: 'geekblue' },
  { category: 'api', label: 'REST & APIS', color: 'purple' },
  { category: 'devops', label: 'DEVOPS & INFRA', color: 'cyan' },
  { category: 'integrations', label: 'INTEGRATIONS', color: 'magenta' },
  { category: 'workspace', label: 'MEDIA & NOTES', color: 'green' },
]

export const buildSidebarGroupItems = (
  label: string,
  tools: ToolMetadata[],
  color: string,
  collapsed: boolean,
  translate?: (key: string, opts: { defaultValue: string }) => string,
  isAuthenticated = false,
) => {
  if (tools.length === 0) return []
  return [
    {
      type: 'group' as const,
      label,
      children: tools.map((tool) => {
        const displayName = translate ? translate(`tools.${tool.id}`, { defaultValue: tool.shortName }) : tool.shortName
        const labelNode = (
          <div className="flex justify-between items-center gap-2 pr-6 min-w-0">
            <span className="truncate">{displayName}</span>
            {tool.badge && !collapsed && (
              <Tag
                color={color}
                variant="filled"
                className="!m-0 shrink-0 !text-[10px] !px-1.5 !leading-4 !rounded"
              >
                {tool.code}
              </Tag>
            )}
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

        return {
          key: tool.id,
          icon: SIDEBAR_ICON_MAP[tool.icon],
          label: labelNode,
        }
      }),
    },
  ]
}

export const buildSidebarBlocks = (
  tools: ToolMetadata[],
  collapsed: boolean,
  translate?: (key: string, opts: { defaultValue: string }) => string,
  isAuthenticated = false,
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
        items: buildSidebarGroupItems(groupLabel, groupTools, block.color, collapsed, translate, isAuthenticated),
      },
    ]
  })
