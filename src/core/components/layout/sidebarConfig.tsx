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
  PictureOutlined,
} from '@ant-design/icons'
import type { ToolMetadata } from '@/core/types/tools'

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
  PictureOutlined: <PictureOutlined />,
}

export const buildSidebarGroupItems = (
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
      children: tools.map((tool) => {
        const labelNode = (
          <div className="flex justify-between items-center gap-2 pr-6 min-w-0">
            <span className="truncate">{tool.shortName}</span>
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
          return {
            key: tool.id,
            icon: SIDEBAR_ICON_MAP[tool.icon],
            label: labelNode,
            children: tool.children.map((sub) => ({
              key: sub.path,
              label: sub.label,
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
