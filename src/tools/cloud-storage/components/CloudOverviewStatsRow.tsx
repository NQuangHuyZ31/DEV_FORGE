import React from 'react'
import { Card, Col, Progress, Row, Statistic, Typography } from 'antd'
import { DatabaseOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { formatBytes } from '@/core/utils/file'
import type { CloudStorageProvider, CloudStorageStats } from '../types'

const { Text } = Typography

interface Props {
  provider: CloudStorageProvider | undefined
  stats: CloudStorageStats | null
  loading: boolean
}

export const CloudOverviewStatsRow: React.FC<Props> = ({ provider, stats, loading }) => {
  const { t } = useTranslation()
  const usedPercent =
    stats && stats.quota_bytes && stats.quota_bytes > 0
      ? Math.min(100, Math.round((stats.used_bytes / stats.quota_bytes) * 1000) / 10)
      : null

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card size="small" loading={loading}>
          <Statistic
            title={t('cloudExplorer.overviewUsedStorage')}
            value={stats ? formatBytes(stats.used_bytes) : '—'}
            prefix={<DatabaseOutlined />}
          />
          {usedPercent !== null ? (
            <Progress
              percent={usedPercent}
              size="small"
              status={usedPercent >= 90 ? 'exception' : 'active'}
              style={{ marginTop: 8 }}
            />
          ) : null}
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card size="small" loading={loading}>
          <Statistic
            title={t('cloudExplorer.overviewQuotaLimit')}
            value={stats?.quota_bytes ? formatBytes(stats.quota_bytes) : t('cloudExplorer.overviewUnlimited')}
          />
          {stats?.details && provider === 'google_drive' && typeof stats.details.trash_bytes === 'number' ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('cloudExplorer.overviewDriveTrash', { size: formatBytes(stats.details.trash_bytes) })}
            </Text>
          ) : null}
          {stats?.details && provider === 'cloudinary' && stats.details.plan ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('cloudExplorer.overviewCloudinaryPlan', { plan: String(stats.details.plan) })}
              {typeof stats.details.bandwidth_bytes === 'number'
                ? ` · ${t('cloudExplorer.overviewCloudinaryBandwidth', { size: formatBytes(stats.details.bandwidth_bytes) })}`
                : ''}
            </Text>
          ) : null}
          {stats?.details && provider === 'aws_s3' && stats.details.bucket ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('cloudExplorer.overviewS3Bucket', {
                bucket: String(stats.details.bucket),
                region: String(stats.details.region ?? ''),
              })}
            </Text>
          ) : null}
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card size="small" loading={loading}>
          <Statistic
            title={t('cloudExplorer.overviewTotalFiles')}
            value={stats ? stats.files.length : 0}
            suffix={stats?.truncated ? '+' : undefined}
          />
          {stats?.truncated ? (
            <Text type="warning" style={{ fontSize: 12 }}>
              {t('cloudExplorer.overviewLoadedPartial', { count: stats.files.length })}
            </Text>
          ) : null}
        </Card>
      </Col>
    </Row>
  )
}
