import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Card, Progress, Space, Typography, message } from 'antd'
import { CopyOutlined, ScissorOutlined, SwapOutlined, SyncOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import { transferFilesClientFirst } from '../services/directTransfer'
import type { CloudBrowseResult, CloudConnection, CloudStorageProvider } from '../types'
import { CloudExplorerPane, type BreadcrumbCrumb } from './CloudExplorerPane'

const { Text } = Typography

interface PaneState {
  provider: CloudStorageProvider | undefined
  folder: string
  breadcrumbs: BreadcrumbCrumb[]
  data: CloudBrowseResult | null
  loading: boolean
  selected: string[]
}

const CLOUD_PROVIDERS = new Set<string>(['aws_s3', 'cloudinary', 'google_drive'])

const emptyPane = (provider?: CloudStorageProvider): PaneState => ({
  provider,
  folder: '',
  breadcrumbs: [],
  data: null,
  loading: false,
  selected: [],
})

export const CloudDualPaneExplorer: React.FC<{ connections: CloudConnection[] }> = ({ connections }) => {
  const { t } = useTranslation()
  const activeProviders = useMemo(
    () => connections.filter((c) => c.connected && CLOUD_PROVIDERS.has(c.provider)),
    [connections],
  )

  const [left, setLeft] = useState<PaneState>(() => emptyPane(activeProviders[0]?.provider as CloudStorageProvider | undefined))
  const [right, setRight] = useState<PaneState>(() =>
    emptyPane((activeProviders[1]?.provider ?? activeProviders[0]?.provider) as CloudStorageProvider | undefined),
  )
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const initializedRef = useRef(false)

  const loadPane = useCallback(async (side: 'left' | 'right', provider: CloudStorageProvider, folder: string, label?: string) => {
    const setter = side === 'left' ? setLeft : setRight
    setter((prev) => {
      let nextCrumbs = prev.breadcrumbs
      if (provider !== prev.provider || folder === '') {
        nextCrumbs = []
      } else if (label) {
        const idx = prev.breadcrumbs.findIndex((c) => c.path === folder)
        nextCrumbs = idx >= 0 ? prev.breadcrumbs.slice(0, idx + 1) : [...prev.breadcrumbs, { path: folder, label }]
      }
      return { ...prev, provider, folder, breadcrumbs: nextCrumbs, loading: true, selected: [] }
    })
    try {
      const data = await cloudConnectionsApi.browse(provider, folder)
      setter((prev) => ({ ...prev, data, loading: false }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.loadError')))
      setter((prev) => ({ ...prev, loading: false }))
    }
  }, [t])

  useEffect(() => {
    if (initializedRef.current || activeProviders.length === 0) return
    initializedRef.current = true
    const p1 = activeProviders[0].provider as CloudStorageProvider
    const p2 = (activeProviders[1]?.provider ?? p1) as CloudStorageProvider
    void loadPane('left', p1, '')
    void loadPane('right', p2, '')
  }, [activeProviders, loadPane])

  const handleTransfer = async (direction: 'l2r' | 'r2l', mode: 'copy' | 'move') => {
    const src = direction === 'l2r' ? left : right
    const dst = direction === 'l2r' ? right : left
    if (!src.provider || !dst.provider || !src.data || src.selected.length === 0) return

    const items = src.data.files.filter((f) => src.selected.includes(f.object_key))
    setBusy(true)
    setProgress({ done: 0, total: items.length })
    try {
      const res = await transferFilesClientFirst({
        sourceProvider: src.provider,
        targetProvider: dst.provider,
        targetFolder: dst.folder,
        mode,
        items,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      const msg = t('cloudExplorer.transferDone', { count: res.transferred, failed: res.failed })
      if (res.failed > 0 && res.transferred === 0) {
        message.error(res.errors[0] || msg)
      } else if (res.failed > 0) {
        message.warning(`${msg}${res.errors[0] ? ` — ${res.errors[0]}` : ''}`)
      } else {
        message.success(msg)
      }
      if (mode === 'move') await loadPane(direction === 'l2r' ? 'left' : 'right', src.provider, src.folder)
      await loadPane(direction === 'l2r' ? 'right' : 'left', dst.provider, dst.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.transferError')))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  const handleSync = async (direction: 'l2r' | 'r2l') => {
    const src = direction === 'l2r' ? left : right
    const dst = direction === 'l2r' ? right : left
    if (!src.provider || !dst.provider || !src.data || !dst.data) return

    const existing = new Set(dst.data.files.map((f) => `${f.name.toLowerCase()}:${f.size_bytes}`))
    const missing = src.data.files.filter((f) => !existing.has(`${f.name.toLowerCase()}:${f.size_bytes}`))
    const skipped = src.data.files.length - missing.length

    if (missing.length === 0) {
      message.success(t('cloudExplorer.syncDone', { copied: 0, skipped, failed: 0 }))
      return
    }

    setBusy(true)
    setProgress({ done: 0, total: missing.length })
    try {
      const res = await transferFilesClientFirst({
        sourceProvider: src.provider,
        targetProvider: dst.provider,
        targetFolder: dst.folder,
        mode: 'copy',
        items: missing,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      const msg = t('cloudExplorer.syncDone', { copied: res.transferred, skipped, failed: res.failed })
      if (res.failed > 0 && res.transferred === 0) {
        message.error(res.errors[0] || msg)
      } else if (res.failed > 0) {
        message.warning(`${msg}${res.errors[0] ? ` — ${res.errors[0]}` : ''}`)
      } else {
        message.success(msg)
      }
      await loadPane(direction === 'l2r' ? 'right' : 'left', dst.provider, dst.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.syncError')))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  const handleDelete = async (side: 'left' | 'right', objectKey: string) => {
    const pane = side === 'left' ? left : right
    if (!pane.provider) return
    try {
      await cloudConnectionsApi.deleteRemote(pane.provider, objectKey)
      message.success(t('cloudExplorer.deleteSuccess'))
      await loadPane(side, pane.provider, pane.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.deleteError')))
    }
  }

  const handleCreateFolder = async (side: 'left' | 'right', name: string) => {
    const pane = side === 'left' ? left : right
    if (!pane.provider) return
    const fullPath = pane.folder ? `${pane.folder}/${name}` : name
    try {
      await cloudConnectionsApi.createFolder(pane.provider, fullPath)
      message.success(t('cloudExplorer.folderCreated'))
      await loadPane(side, pane.provider, pane.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.actionError')))
    }
  }

  const handleDeleteFolder = async (side: 'left' | 'right', folderPath: string) => {
    const pane = side === 'left' ? left : right
    if (!pane.provider) return
    try {
      await cloudConnectionsApi.deleteFolder(pane.provider, folderPath)
      message.success(t('cloudExplorer.folderDeleted'))
      await loadPane(side, pane.provider, pane.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.actionError')))
    }
  }

  const handleRenameFile = async (side: 'left' | 'right', objectKey: string, newName: string) => {
    const pane = side === 'left' ? left : right
    if (!pane.provider) return
    try {
      await cloudConnectionsApi.renameFile(pane.provider, objectKey, newName)
      message.success(t('cloudExplorer.fileRenamed'))
      await loadPane(side, pane.provider, pane.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.actionError')))
    }
  }

  if (activeProviders.length === 0) {
    return <Alert type="info" showIcon message={t('cloudExplorer.needConnection')} />
  }

  const canL2R = Boolean(left.provider && right.provider && left.selected.length > 0 && !busy)
  const canR2L = Boolean(left.provider && right.provider && right.selected.length > 0 && !busy)

  return (
    <div className="flex flex-col gap-3">
      <Card size="small">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Space wrap size="small">
            <Button size="small" type="primary" icon={<CopyOutlined />} disabled={!canL2R} loading={busy} onClick={() => void handleTransfer('l2r', 'copy')}>
              {t('cloudExplorer.copyL2R')} ({left.selected.length})
            </Button>
            <Button size="small" icon={<ScissorOutlined />} disabled={!canL2R} loading={busy} onClick={() => void handleTransfer('l2r', 'move')}>
              {t('cloudExplorer.moveL2R')}
            </Button>
            <Button size="small" icon={<SyncOutlined />} disabled={!left.provider || !right.provider || busy} loading={busy} onClick={() => void handleSync('l2r')}>
              {t('cloudExplorer.syncL2R')}
            </Button>
          </Space>

          <Text type="secondary" className="hidden md:inline-flex items-center gap-1 text-xs">
            <SwapOutlined /> {t('cloudExplorer.dualPaneHint')}
          </Text>

          <Space wrap size="small">
            <Button size="small" type="primary" icon={<CopyOutlined />} disabled={!canR2L} loading={busy} onClick={() => void handleTransfer('r2l', 'copy')}>
              {t('cloudExplorer.copyR2L')} ({right.selected.length})
            </Button>
            <Button size="small" icon={<ScissorOutlined />} disabled={!canR2L} loading={busy} onClick={() => void handleTransfer('r2l', 'move')}>
              {t('cloudExplorer.moveR2L')}
            </Button>
            <Button size="small" icon={<SyncOutlined />} disabled={!left.provider || !right.provider || busy} loading={busy} onClick={() => void handleSync('r2l')}>
              {t('cloudExplorer.syncR2L')}
            </Button>
          </Space>
        </div>
        {progress && (
          <div className="mt-2 flex items-center gap-3">
            <Progress
              percent={Math.round((progress.done / Math.max(1, progress.total)) * 100)}
              size="small"
              className="!m-0 flex-1"
            />
            <Text type="secondary" className="text-xs shrink-0">
              {progress.done}/{progress.total}
            </Text>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CloudExplorerPane
          title={t('cloudExplorer.leftPane')}
          provider={left.provider}
          connections={activeProviders}
          folder={left.folder}
          breadcrumbs={left.breadcrumbs}
          data={left.data}
          loading={left.loading}
          selectedKeys={left.selected}
          onProviderChange={(p) => void loadPane('left', p, '')}
          onNavigateFolder={(f, lbl) => left.provider && void loadPane('left', left.provider, f, lbl)}
          onRefresh={() => left.provider && void loadPane('left', left.provider, left.folder)}
          onToggleSelect={(k) =>
            setLeft((p) => ({ ...p, selected: p.selected.includes(k) ? p.selected.filter((x) => x !== k) : [...p.selected, k] }))
          }
          onDeleteFile={(k) => void handleDelete('left', k)}
          onCreateFolder={(name) => handleCreateFolder('left', name)}
          onDeleteFolder={(path) => void handleDeleteFolder('left', path)}
          onRenameFile={(k, newName) => handleRenameFile('left', k, newName)}
        />
        <CloudExplorerPane
          title={t('cloudExplorer.rightPane')}
          provider={right.provider}
          connections={activeProviders}
          folder={right.folder}
          breadcrumbs={right.breadcrumbs}
          data={right.data}
          loading={right.loading}
          selectedKeys={right.selected}
          onProviderChange={(p) => void loadPane('right', p, '')}
          onNavigateFolder={(f, lbl) => right.provider && void loadPane('right', right.provider, f, lbl)}
          onRefresh={() => right.provider && void loadPane('right', right.provider, right.folder)}
          onToggleSelect={(k) =>
            setRight((p) => ({ ...p, selected: p.selected.includes(k) ? p.selected.filter((x) => x !== k) : [...p.selected, k] }))
          }
          onDeleteFile={(k) => void handleDelete('right', k)}
          onCreateFolder={(name) => handleCreateFolder('right', name)}
          onDeleteFolder={(path) => void handleDeleteFolder('right', path)}
          onRenameFile={(k, newName) => handleRenameFile('right', k, newName)}
        />
      </div>
    </div>
  )
}
