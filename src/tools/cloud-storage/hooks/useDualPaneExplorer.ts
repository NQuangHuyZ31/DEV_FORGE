import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { CLOUD_PROVIDER_KEYS } from '../config/providers'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import { transferFilesClientFirst } from '../services/directTransfer'
import type { CloudBrowseResult, CloudConnection, CloudRemoteFile, CloudStorageProvider } from '../types'
import type { BreadcrumbCrumb } from '../components/CloudExplorerPane'

export type PaneSide = 'left' | 'right'

export interface PaneState {
  provider: CloudStorageProvider | undefined
  folder: string
  breadcrumbs: BreadcrumbCrumb[]
  data: CloudBrowseResult | null
  loading: boolean
  selected: string[]
}

const emptyPane = (provider?: CloudStorageProvider): PaneState => ({
  provider,
  folder: '',
  breadcrumbs: [],
  data: null,
  loading: false,
  selected: [],
})

export function useDualPaneExplorer(connections: CloudConnection[]) {
  const { t } = useTranslation()
  const activeProviders = useMemo(
    () => connections.filter((c) => c.connected && CLOUD_PROVIDER_KEYS.has(c.provider)),
    [connections],
  )
  const [panes, setPanes] = useState<{ left: PaneState; right: PaneState }>(() => ({
    left: emptyPane(activeProviders[0]?.provider as CloudStorageProvider | undefined),
    right: emptyPane((activeProviders[1]?.provider ?? activeProviders[0]?.provider) as CloudStorageProvider | undefined),
  }))
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const initializedRef = useRef(false)

  const loadPane = useCallback(async (side: PaneSide, provider: CloudStorageProvider, folder: string, label?: string) => {
    setPanes((prev) => {
      const cur = prev[side]
      let nextCrumbs = cur.breadcrumbs
      if (provider !== cur.provider || folder === '') {
        nextCrumbs = []
      } else if (label) {
        const idx = cur.breadcrumbs.findIndex((c) => c.path === folder)
        nextCrumbs = idx >= 0 ? cur.breadcrumbs.slice(0, idx + 1) : [...cur.breadcrumbs, { path: folder, label }]
      }
      return { ...prev, [side]: { ...cur, provider, folder, breadcrumbs: nextCrumbs, loading: true, selected: [] } }
    })
    try {
      const data = await cloudConnectionsApi.browse(provider, folder)
      setPanes((prev) => ({ ...prev, [side]: { ...prev[side], data, loading: false } }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.loadError')))
      setPanes((prev) => ({ ...prev, [side]: { ...prev[side], loading: false } }))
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

  const runBatch = async (
    direction: 'l2r' | 'r2l',
    mode: 'copy' | 'move',
    items: CloudRemoteFile[],
    formatMsg: (res: { transferred: number; failed: number }) => string,
    fallbackErr: string,
  ) => {
    const srcSide: PaneSide = direction === 'l2r' ? 'left' : 'right'
    const dstSide: PaneSide = direction === 'l2r' ? 'right' : 'left'
    const src = panes[srcSide]
    const dst = panes[dstSide]
    if (!src.provider || !dst.provider || items.length === 0) return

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
      const msg = formatMsg(res)
      if (res.failed > 0 && res.transferred === 0) message.error(res.errors[0] || msg)
      else if (res.failed > 0) message.warning(`${msg}${res.errors[0] ? ` — ${res.errors[0]}` : ''}`)
      else message.success(msg)

      if (mode === 'move') await loadPane(srcSide, src.provider, src.folder)
      await loadPane(dstSide, dst.provider, dst.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, fallbackErr))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  const handleTransfer = (direction: 'l2r' | 'r2l', mode: 'copy' | 'move') => {
    const src = panes[direction === 'l2r' ? 'left' : 'right']
    const items = src.data?.files.filter((f) => src.selected.includes(f.object_key)) ?? []
    return runBatch(
      direction,
      mode,
      items,
      (res) => t('cloudExplorer.transferDone', { count: res.transferred, failed: res.failed }),
      t('cloudExplorer.transferError'),
    )
  }

  const handleSync = (direction: 'l2r' | 'r2l') => {
    const src = panes[direction === 'l2r' ? 'left' : 'right']
    const dst = panes[direction === 'l2r' ? 'right' : 'left']
    if (!src.data || !dst.data) return
    const existing = new Set(dst.data.files.map((f) => `${f.name.toLowerCase()}:${f.size_bytes}`))
    const missing = src.data.files.filter((f) => !existing.has(`${f.name.toLowerCase()}:${f.size_bytes}`))
    const skipped = src.data.files.length - missing.length
    if (missing.length === 0) {
      message.success(t('cloudExplorer.syncDone', { copied: 0, skipped, failed: 0 }))
      return Promise.resolve()
    }
    return runBatch(
      direction,
      'copy',
      missing,
      (res) => t('cloudExplorer.syncDone', { copied: res.transferred, skipped, failed: res.failed }),
      t('cloudExplorer.syncError'),
    )
  }

  const runPaneAction = async (
    side: PaneSide,
    action: (provider: CloudStorageProvider, folder: string) => Promise<unknown>,
    successMsg: string,
    fallbackErr = t('cloudExplorer.actionError'),
  ) => {
    const pane = panes[side]
    if (!pane.provider) return
    try {
      await action(pane.provider, pane.folder)
      message.success(successMsg)
      await loadPane(side, pane.provider, pane.folder)
    } catch (err) {
      message.error(extractApiErrorMessage(err, fallbackErr))
    }
  }

  const toggleSelect = (side: PaneSide, key: string) => {
    setPanes((prev) => {
      const cur = prev[side]
      const selected = cur.selected.includes(key) ? cur.selected.filter((x) => x !== key) : [...cur.selected, key]
      return { ...prev, [side]: { ...cur, selected } }
    })
  }

  return {
    activeProviders, panes, busy, progress, loadPane, toggleSelect,
    handleTransfer, handleSync, runPaneAction,
  }
}
