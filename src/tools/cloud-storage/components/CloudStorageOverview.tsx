import React from 'react'
import { Alert, Empty, Space } from 'antd'
import { useTranslation } from 'react-i18next'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import { useCloudStorageOverview } from '../hooks/useCloudStorageOverview'
import type { CloudConnection } from '../types'
import { CloudExplorerPane } from './CloudExplorerPane'
import { CloudOverviewStatsRow } from './CloudOverviewStatsRow'

interface Props {
  connections: CloudConnection[]
}

export const CloudStorageOverview: React.FC<Props> = ({ connections }) => {
  const { t } = useTranslation()
  const {
    activeConnections,
    effectiveProvider,
    setSelectedProvider,
    stats,
    statsLoading,
    error,
    folder,
    breadcrumbs,
    browseData,
    browseLoading,
    selectedKeys,
    loadStats,
    loadFolder,
    toggleSelect,
    runAction,
  } = useCloudStorageOverview(connections)

  if (activeConnections.length === 0) {
    return <Empty description={t('cloudExplorer.needConnection')} style={{ marginTop: 32 }} />
  }

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      {error ? <Alert type="error" showIcon message={error} /> : null}

      <CloudOverviewStatsRow provider={effectiveProvider} stats={stats} loading={statsLoading} />

      <CloudExplorerPane
        title={t('cloudExplorer.tabOverview')}
        provider={effectiveProvider}
        connections={activeConnections}
        folder={folder}
        breadcrumbs={breadcrumbs}
        data={browseData}
        loading={browseLoading}
        selectedKeys={selectedKeys}
        onProviderChange={(p) => setSelectedProvider(p)}
        onNavigateFolder={(f, lbl) => effectiveProvider && void loadFolder(effectiveProvider, f, lbl)}
        onRefresh={() => {
          if (!effectiveProvider) return
          void Promise.all([loadStats(effectiveProvider), loadFolder(effectiveProvider, folder)])
        }}
        onToggleSelect={toggleSelect}
        onDeleteFile={(k) =>
          void runAction(
            (p) => cloudConnectionsApi.deleteRemote(p, k),
            t('cloudExplorer.deleteSuccess'),
            t('cloudExplorer.deleteError'),
          )
        }
        onCreateFolder={(name) =>
          runAction(
            (p, fld) => cloudConnectionsApi.createFolder(p, fld ? `${fld}/${name}` : name),
            t('cloudExplorer.folderCreated'),
          )
        }
        onDeleteFolder={(path) =>
          void runAction((p) => cloudConnectionsApi.deleteFolder(p, path), t('cloudExplorer.folderDeleted'))
        }
        onRenameFile={(k, newName) =>
          runAction((p) => cloudConnectionsApi.renameFile(p, k, newName), t('cloudExplorer.fileRenamed'))
        }
      />
    </Space>
  )
}
