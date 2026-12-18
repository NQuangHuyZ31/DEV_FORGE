import React from 'react'
import { Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { ToolMetadata } from '@/core/types/tools'

const { Text } = Typography

interface ToolSeoSummaryProps {
  tool?: ToolMetadata
}

export const ToolSeoSummary: React.FC<ToolSeoSummaryProps> = ({ tool }) => {
  const { t } = useTranslation()
  if (!tool) return null

  const seoTitle = t(`seo.${tool.id}.title`, { defaultValue: tool.name })
  const seoDesc = t(`seo.${tool.id}.description`, { defaultValue: tool.description })

  return (
    <section
      aria-label={seoTitle}
      className="mt-8 pt-4 border-t border-slate-200/70 dark:border-slate-800/80 text-xs"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300 m-0">
          {seoTitle}
        </h2>
        <Text type="secondary" className="!text-xs leading-relaxed">
          {seoDesc}
        </Text>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {tool.tags.slice(0, 8).map((tag) => (
            <Tag key={tag} variant="filled" className="!text-[11px] !m-0">
              #{tag}
            </Tag>
          ))}
        </div>
      </div>
    </section>
  )
}
