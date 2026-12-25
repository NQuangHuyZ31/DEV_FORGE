import React, { useMemo, useState } from 'react'
import { Empty, Input, Tag, Typography, theme } from 'antd'
import { ClockCircleOutlined, SearchOutlined, StarFilled } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/core/hooks/useAuth'
import { useToolHistory } from '@/core/hooks/useToolHistory'
import { SIDEBAR_CATEGORY_BLOCKS } from '@/core/components/layout/sidebarConfig'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import { ToolLauncherCard } from './ToolLauncherCard'

const { Title, Text } = Typography

interface HomeLauncherPageProps {
  tools: ToolMetadata[]
  onSelectTool: (id: ToolId) => void
}

const COLOR_BY_CATEGORY = new Map(
  SIDEBAR_CATEGORY_BLOCKS.map((block) => [block.category, block.color]),
)

export const HomeLauncherPage: React.FC<HomeLauncherPageProps> = ({ tools, onSelectTool }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const { user } = useAuth()
  const { recentIds, favoriteIds, toggleFavorite } = useToolHistory()
  const [query, setQuery] = useState('')

  const trimmed = query.trim().toLowerCase()
  const isAuthenticated = Boolean(user)

  const filteredTools = useMemo(() => {
    if (!trimmed) return tools
    return tools.filter((tool) => {
      const localized = t(`tools.${tool.id}`, { defaultValue: tool.name }).toLowerCase()
      return (
        tool.name.toLowerCase().includes(trimmed) ||
        localized.includes(trimmed) ||
        tool.code.toLowerCase().includes(trimmed) ||
        tool.description.toLowerCase().includes(trimmed) ||
        tool.tags.some((tag) => tag.toLowerCase().includes(trimmed))
      )
    })
  }, [tools, trimmed, t])

  const toolById = useMemo(() => new Map(tools.map((item) => [item.id, item])), [tools])

  const favoriteTools = useMemo(
    () => favoriteIds.map((id) => toolById.get(id)).filter((x): x is ToolMetadata => Boolean(x)),
    [favoriteIds, toolById],
  )
  const recentTools = useMemo(
    () =>
      recentIds
        .filter((id) => !favoriteIds.includes(id))
        .map((id) => toolById.get(id))
        .filter((x): x is ToolMetadata => Boolean(x)),
    [recentIds, favoriteIds, toolById],
  )

  const renderGrid = (items: ToolMetadata[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {items.map((tool) => (
        <ToolLauncherCard
          key={tool.id}
          tool={tool}
          accentColor={COLOR_BY_CATEGORY.get(tool.category) ?? 'blue'}
          isFavorite={favoriteIds.includes(tool.id)}
          isAuthenticated={isAuthenticated}
          onSelect={() => onSelectTool(tool.id)}
          onToggleFavorite={() => toggleFavorite(tool.id)}
        />
      ))}
    </div>
  )

  return (
    <div className="flex flex-col gap-6 max-w-[1280px] mx-auto w-full">
      {/* Compact Hero + Search */}
      <section
        className="rounded-2xl p-5 sm:p-7 flex flex-col gap-4 items-center text-center"
        style={{
          background: `radial-gradient(circle at 20% 0%, rgba(22, 119, 255, 0.12), transparent 55%),
                       radial-gradient(circle at 80% 100%, rgba(114, 46, 209, 0.12), transparent 55%),
                       ${token.colorBgContainer}`,
          border: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Tag color="blue" variant="filled" className="!m-0 !px-2.5 !py-0.5 !rounded-full !text-xs font-medium">
          {t('home.badge', { count: tools.length })}
        </Tag>
        <div className="max-w-2xl">
          <Title level={1} className="!m-0 !text-2xl sm:!text-3xl !font-bold tracking-tight">
            {t('home.title')}
          </Title>
          <Text type="secondary" className="block mt-1.5 text-sm sm:text-[15px]">
            {t('home.subtitle')}
          </Text>
        </div>
        <Input
          size="large"
          allowClear
          prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
          placeholder={t('home.searchPlaceholder', { count: tools.length })}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onPressEnter={() => {
            if (filteredTools.length > 0) onSelectTool(filteredTools[0].id)
          }}
          className="max-w-xl !rounded-xl"
        />
      </section>

      {/* Pinned Favorites */}
      {!trimmed && favoriteTools.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <StarFilled style={{ color: '#faad14' }} />
            <Text strong className="!text-xs uppercase tracking-wider" type="secondary">
              {t('home.favorites')}
            </Text>
          </div>
          {renderGrid(favoriteTools)}
        </section>
      )}

      {/* Recently Used */}
      {!trimmed && recentTools.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <ClockCircleOutlined style={{ color: token.colorPrimary }} />
            <Text strong className="!text-xs uppercase tracking-wider" type="secondary">
              {t('home.recent')}
            </Text>
          </div>
          {renderGrid(recentTools)}
        </section>
      )}

      {/* Grouped Categories or Empty State */}
      {filteredTools.length === 0 ? (
        <Empty description={t('home.noResults', { query })} className="py-12" />
      ) : (
        SIDEBAR_CATEGORY_BLOCKS.map((block) => {
          const groupTools = filteredTools.filter((tool) => tool.category === block.category)
          if (groupTools.length === 0) return null
          return (
            <section key={block.category} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <Text strong className="!text-xs uppercase tracking-wider" type="secondary">
                  {block.label}
                </Text>
                <Tag className="!m-0 !text-[10px] !leading-4 !px-1.5" variant="filled">
                  {groupTools.length}
                </Tag>
              </div>
              {renderGrid(groupTools)}
            </section>
          )
        })
      )}
    </div>
  )
}
