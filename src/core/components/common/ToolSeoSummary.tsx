import React from 'react'
import { Tooltip } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ToolMetadata } from '@/core/types/tools'

interface ToolSeoSummaryProps {
  tool?: ToolMetadata
}

export const ToolSeoSummary: React.FC<ToolSeoSummaryProps> = ({ tool }) => {
  const { t } = useTranslation()
  if (!tool) return null

  const seoTitle = t(`seo.${tool.id}.title`, { defaultValue: tool.name })
  const seoDesc = t(`seo.${tool.id}.description`, { defaultValue: tool.description })
  const tagsSummary = tool.tags.slice(0, 8).map((tag) => `#${tag}`).join(' · ')

  return (
    <section
      aria-label={seoTitle}
      className="mt-6 pt-3 border-t border-slate-200/60 dark:border-slate-800/60"
    >
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate">
          <strong className="font-medium text-slate-600 dark:text-slate-300">{seoTitle}</strong>
          {' — '}
          {seoDesc}
        </span>
        {tagsSummary && (
          <Tooltip title={tagsSummary}>
            <InfoCircleOutlined className="shrink-0 opacity-70 hover:opacity-100 cursor-help" />
          </Tooltip>
        )}
      </div>
    </section>
  )
}
