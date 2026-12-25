import { useCallback, useEffect, useMemo, useState } from 'react'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import type { BreadcrumbCrumb } from '../components/CloudExplorerPane'
import { CLOUD_PROVIDER_KEYS, CLOUD_PROVIDER_META } from '../config/providers'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudBrowseResult, CloudConnection, CloudStorageProvider, CloudStorageStats } from '../types'

function buildBreadcrumbs(
  provider: CloudStorageProvider,
  folder: string,
  prev: BreadcrumbCrumb[],
  label?: string,
): BreadcrumbCrumb[] {
  if (!folder) return []
  if (provider === 'google_drive') {
    const idx = prev.findIndex((c) => c.path === folder)
    return idx >= 0 ? prev.slice(0, idx + 1) : [...prev, { path: folder, label: label ?? folder }]
  }
  const parts = folder.split('/').filter(Boolean)
  return parts.map((part, i) => ({ path: parts.slice(0, i + 1).join('/'), label: part }))
}

export function useCloudStorageOverview(connections: CloudConnection[]) {
  const { t } = useTranslation()

  const activeConnections = useMemo(
    () => connections.filter((c) => c.connected && CLOUD_PROVIDER_KEYS.has(c.provider)),
    [connections],
  )

  const connectedProviders = useMemo(
    () =>
      activeConnections.map((c) => ({
        provider: c.provider as CloudStorageProvider,
        label: `${CLOUD_PROVIDER_META[c.provider as CloudStorageProvider].label}${c.account_username ? ` (${c.account_username})` : ''}`,
      })),
    [activeConnections],
  )

  const [selectedProvider, setSelectedProvider] = useState<CloudStorageProvider | undefined>(undefined)
  const [stats, setStats] = useState<CloudStorageStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [folder, setFolder] = useState('')
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbCrumb[]>([])
  const [browseData, setBrowseData] = useState<CloudBrowseResult | null>(null)
  const [browseLoading, setBrowseLoading] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])

  const effectiveProvider = useMemo(() => {
    if (selectedProvider && connectedProviders.some((p) => p.provider === selectedProvider)) {
      return selectedProvider
    }
    return connectedProviders[0]?.provider
  }, [connectedProviders, selectedProvider])

  const loadStats = useCallback(
    async (provider: CloudStorageProvider) => {
      setStatsLoading(true)
      setError(null)
      try {
        const res = await cloudConnectionsApi.getStats(provider)
        setStats(res)
      } catch (err) {
        setError(err instanceof Error ? err.message : t('cloudExplorer.overviewLoadError'))
      } finally {
        setStatsLoading(false)
      }
    },
    [t],
  )

  const loadFolder = useCallback(
    async (provider: CloudStorageProvider, targetFolder: string, label?: string) => {
      setBrowseLoading(true)
      try {
        const res = await cloudConnectionsApi.browse(provider, targetFolder)
        setFolder(res.folder)
        setBreadcrumbs((prev) => buildBreadcrumbs(provider, res.folder, prev, label))
        setBrowseData(res)
        setSelectedKeys([])
      } catch (err) {
        void message.error(err instanceof Error ? err.message : t('cloudExplorer.loadError'))
      } finally {
        setBrowseLoading(false)
      }
    },
    [t],
  )

  useEffect(() => {
    if (!effectiveProvider) return
    let active = true
    void Promise.resolve().then(async () => {
      if (!active) return
      setFolder('')
      setBreadcrumbs([])
      await Promise.all([loadStats(effectiveProvider), loadFolder(effectiveProvider, '')])
    })
    return () => {
      active = false
    }
  }, [effectiveProvider, loadStats, loadFolder])

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const runAction = async (
    action: (provider: CloudStorageProvider, currentFolder: string) => Promise<unknown>,
    successMsg: string,
    errorMsg = t('cloudExplorer.actionError'),
  ) => {
    if (!effectiveProvider) return
    try {
      await action(effectiveProvider, folder)
      void message.success(successMsg)
      await Promise.all([loadStats(effectiveProvider), loadFolder(effectiveProvider, folder)])
    } catch (err) {
      void message.error(err instanceof Error ? err.message : errorMsg)
    }
  }

  return {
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
  }
}
