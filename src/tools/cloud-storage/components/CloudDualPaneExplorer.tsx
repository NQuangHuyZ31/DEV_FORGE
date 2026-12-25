import React from 'react'
import { Alert, Button, Card, Progress, Space, Typography } from 'antd'
import { CopyOutlined, ScissorOutlined, SwapOutlined, SyncOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import { useDualPaneExplorer, type PaneSide } from '../hooks/useDualPaneExplorer'
import type { CloudConnection } from '../types'
import { CloudExplorerPane } from './CloudExplorerPane'

const { Text } = Typography

export const CloudDualPaneExplorer: React.FC<{ connections: CloudConnection[] }> = ({ connections }) => {
  const { t } = useTranslation()
  const {
    activeProviders, panes, busy, progress, loadPane, toggleSelect,
    handleTransfer, handleSync, runPaneAction,
  } = useDualPaneExplorer(connections)

  if (activeProviders.length === 0) {
    return <Alert type="info" showIcon message={t('cloudExplorer.needConnection')} />
  }

  const hasBoth = Boolean(panes.left.provider && panes.right.provider)
  const canL2R = hasBoth && panes.left.selected.length > 0 && !busy
  const canR2L = hasBoth && panes.right.selected.length > 0 && !busy

  return (
    <div className="flex flex-col gap-3">
      <Card size="small">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Space wrap size="small">
            <Button size="small" type="primary" icon={<CopyOutlined />} disabled={!canL2R} loading={busy} onClick={() => void handleTransfer('l2r', 'copy')}>
              {t('cloudExplorer.copyL2R')} ({panes.left.selected.length})
            </Button>
            <Button size="small" icon={<ScissorOutlined />} disabled={!canL2R} loading={busy} onClick={() => void handleTransfer('l2r', 'move')}>
              {t('cloudExplorer.moveL2R')}
            </Button>
            <Button size="small" icon={<SyncOutlined />} disabled={!hasBoth || busy} loading={busy} onClick={() => void handleSync('l2r')}>
              {t('cloudExplorer.syncL2R')}
            </Button>
          </Space>

          <Text type="secondary" className="hidden md:inline-flex items-center gap-1 text-xs">
            <SwapOutlined /> {t('cloudExplorer.dualPaneHint')}
          </Text>

          <Space wrap size="small">
            <Button size="small" type="primary" icon={<CopyOutlined />} disabled={!canR2L} loading={busy} onClick={() => void handleTransfer('r2l', 'copy')}>
              {t('cloudExplorer.copyR2L')} ({panes.right.selected.length})
            </Button>
            <Button size="small" icon={<ScissorOutlined />} disabled={!canR2L} loading={busy} onClick={() => void handleTransfer('r2l', 'move')}>
              {t('cloudExplorer.moveR2L')}
            </Button>
            <Button size="small" icon={<SyncOutlined />} disabled={!hasBoth || busy} loading={busy} onClick={() => void handleSync('r2l')}>
              {t('cloudExplorer.syncR2L')}
            </Button>
          </Space>
        </div>
        {progress && (
          <div className="mt-2 flex items-center gap-3">
            <Progress percent={Math.round((progress.done / Math.max(1, progress.total)) * 100)} size="small" className="!m-0 flex-1" />
            <Text type="secondary" className="text-xs shrink-0">{progress.done}/{progress.total}</Text>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(['left', 'right'] as PaneSide[]).map((side) => {
          const pane = panes[side]
          return (
            <CloudExplorerPane
              key={side}
              title={t(side === 'left' ? 'cloudExplorer.leftPane' : 'cloudExplorer.rightPane')}
              provider={pane.provider}
              connections={activeProviders}
              folder={pane.folder}
              breadcrumbs={pane.breadcrumbs}
              data={pane.data}
              loading={pane.loading}
              selectedKeys={pane.selected}
              onProviderChange={(p) => void loadPane(side, p, '')}
              onNavigateFolder={(f, lbl) => pane.provider && void loadPane(side, pane.provider, f, lbl)}
              onRefresh={() => pane.provider && void loadPane(side, pane.provider, pane.folder)}
              onToggleSelect={(k) => toggleSelect(side, k)}
              onDeleteFile={(k) => void runPaneAction(side, (p) => cloudConnectionsApi.deleteRemote(p, k), t('cloudExplorer.deleteSuccess'), t('cloudExplorer.deleteError'))}
              onCreateFolder={(name) => runPaneAction(side, (p, fld) => cloudConnectionsApi.createFolder(p, fld ? `${fld}/${name}` : name), t('cloudExplorer.folderCreated'))}
              onDeleteFolder={(path) => void runPaneAction(side, (p) => cloudConnectionsApi.deleteFolder(p, path), t('cloudExplorer.folderDeleted'))}
              onRenameFile={(k, newName) => runPaneAction(side, (p) => cloudConnectionsApi.renameFile(p, k, newName), t('cloudExplorer.fileRenamed'))}
            />
          )
        })}
      </div>
    </div>
  )
}
