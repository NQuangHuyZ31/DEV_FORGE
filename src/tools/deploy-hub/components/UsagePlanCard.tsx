import React from 'react'
import { Card, Progress, Space, Tag, Typography } from 'antd'
import { DashboardOutlined, InfoCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { DeployUsage, DeployUsageMetric } from '../types/deploy'

const { Text } = Typography

interface UsagePlanCardProps {
  usage: DeployUsage | null
}

function formatMetricValue(value: number | null, unit: string): string {
  if (value === null || !Number.isFinite(value)) return '—'
  if (unit === 'bytes') {
    if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GB`
    if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MB`
    if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`
    return `${value} B`
  }
  if (unit === 'minutes') return `${Math.round(value)} min`
  return `${value}`
}

function renderMetric(m: DeployUsageMetric) {
  const hasLimit = typeof m.limit === 'number' && m.limit > 0 && typeof m.used === 'number'
  const percent = hasLimit ? Math.min(100, Math.round(((m.used as number) / (m.limit as number)) * 100)) : 0
  return (
    <div key={m.key} className="min-w-[160px] flex-1">
      <div className="flex items-center justify-between text-xs gap-2">
        <Text type="secondary">{m.label}</Text>
        <Text strong className="font-mono">
          {formatMetricValue(m.used, m.unit)}
          {m.limit !== null ? ` / ${formatMetricValue(m.limit, m.unit)}` : ''}
        </Text>
      </div>
      {hasLimit && (
        <Progress
          percent={percent}
          size="small"
          showInfo={false}
          status={percent >= 90 ? 'exception' : percent >= 75 ? 'active' : 'normal'}
        />
      )}
    </div>
  )
}

export const UsagePlanCard: React.FC<UsagePlanCardProps> = ({ usage }) => {
  const { t } = useTranslation()
  if (!usage) return null

  return (
    <Card size="small" className="config-card">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Space size={8} wrap>
            <DashboardOutlined className="opacity-75" />
            <Text strong className="text-xs sm:text-sm">{t('deployHub.usageTitle')}</Text>
            {usage.plan && (
              <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                {t('deployHub.planLabel')}: {usage.plan}
              </Tag>
            )}
            {usage.account_name && (
              <Text type="secondary" className="text-xs">{usage.account_name}</Text>
            )}
          </Space>
        </div>

        {usage.metrics.length > 0 && (
          <div className="flex flex-wrap gap-4 pt-1">
            {usage.metrics.map(renderMetric)}
          </div>
        )}

        {usage.note && (
          <div className="flex items-start gap-1.5 text-xs opacity-70 pt-0.5">
            <InfoCircleOutlined className="mt-0.5 shrink-0" />
            <span>{usage.note}</span>
          </div>
        )}
      </div>
    </Card>
  )
}
