import React from 'react'
import { Button, Tag, Tooltip, Typography, theme } from 'antd'
import { LockOutlined, StarFilled, StarOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { SIDEBAR_ICON_MAP } from '@/core/components/layout/sidebarConfig'
import type { ToolMetadata } from '@/core/types/tools'

const { Text, Paragraph } = Typography

interface ToolLauncherCardProps {
  tool: ToolMetadata
  accentColor: string
  isFavorite: boolean
  isAuthenticated: boolean
  onSelect: () => void
  onToggleFavorite: () => void
}

export const ToolLauncherCard: React.FC<ToolLauncherCardProps> = ({
  tool,
  accentColor,
  isFavorite,
  isAuthenticated,
  onSelect,
  onToggleFavorite,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const displayName = t(`tools.${tool.id}`, { defaultValue: tool.name })
  const showLock = Boolean(tool.requiresAuth && !isAuthenticated)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      className="group relative flex flex-col gap-2.5 p-4 rounded-xl cursor-pointer transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      style={{
        backgroundColor: token.colorBgContainer,
        border: `1px solid ${token.colorBorderSecondary}`,
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base"
            style={{
              backgroundColor: token.colorFillTertiary,
              color: token.colorPrimary,
            }}
          >
            {SIDEBAR_ICON_MAP[tool.icon]}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Text strong className="truncate !text-[14px]">
                {displayName}
              </Text>
              {showLock && (
                <Tooltip title={t('home.requiresAuth')}>
                  <LockOutlined style={{ fontSize: 11, color: token.colorTextTertiary }} />
                </Tooltip>
              )}
            </div>
            {tool.badge && (
              <Tag
                color={accentColor}
                variant="filled"
                className="!m-0 !mt-0.5 !text-[10px] !px-1.5 !leading-4 !rounded"
              >
                {tool.badge}
              </Tag>
            )}
          </div>
        </div>

        <Tooltip title={isFavorite ? t('home.unpin') : t('home.pin')}>
          <Button
            type="text"
            size="small"
            aria-label={isFavorite ? t('home.unpin') : t('home.pin')}
            icon={
              isFavorite ? (
                <StarFilled style={{ color: '#faad14' }} />
              ) : (
                <StarOutlined className="opacity-40 group-hover:opacity-100" />
              )
            }
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite()
            }}
          />
        </Tooltip>
      </div>

      <Paragraph
        type="secondary"
        ellipsis={{ rows: 2 }}
        className="!m-0 !text-[12.5px] !leading-relaxed flex-1"
      >
        {tool.description}
      </Paragraph>
    </div>
  )
}
