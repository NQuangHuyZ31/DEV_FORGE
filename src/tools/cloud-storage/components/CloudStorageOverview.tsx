import React from 'react'
import { Alert, Button, Card, Empty, Select, Space, Typography } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useCloudStorageOverview } from '../hooks/useCloudStorageOverview'
import type { CloudConnection, CloudStorageProvider } from '../types'
import { CloudOverviewFilesTable } from './CloudOverviewFilesTable'
import { CloudOverviewStatsRow } from './CloudOverviewStatsRow'

const { Text } = Typography

interface Props {
  connections: CloudConnection[]
}

export const CloudStorageOverview: React.FC<Props> = ({ connections }) => {
  const { t } = useTranslation()
  const {
    connectedProviders,
    effectiveProvider,
    setSelectedProvider,
    stats,
    loading,
    loadingMore,
    error,
    searchQuery,
    setSearchQuery,
    filteredFiles,
    fetchStats,
  } = useCloudStorageOverview(connections)

  if (connectedProviders.length === 0) {
    return <Empty description={t('cloudExplorer.needConnection')} style={{ marginTop: 32 }} />
  }

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Card size="small">
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Text strong>{t('cloudExplorer.overviewSelectLabel')}:</Text>
            <Select<CloudStorageProvider>
              style={{ minWidth: 260 }}
              value={effectiveProvider}
              onChange={(val) => setSelectedProvider(val)}
              options={connectedProviders.map((p) => ({ value: p.provider, label: p.label }))}
            />
          </Space>
          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => effectiveProvider && void fetchStats(effectiveProvider)}
          >
            {t('cloudExplorer.overviewRefresh')}
          </Button>
        </Space>
      </Card>

      {error ? <Alert type="error" showIcon message={error} /> : null}

      <CloudOverviewStatsRow provider={effectiveProvider} stats={stats} loading={loading} />

      <CloudOverviewFilesTable
        provider={effectiveProvider}
        files={filteredFiles}
        loading={loading}
        loadingMore={loadingMore}
        nextCursor={stats?.next_cursor ?? null}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onLoadMore={() => effectiveProvider && stats?.next_cursor && void fetchStats(effectiveProvider, stats.next_cursor)}
      />
    </Space>
  )
}
