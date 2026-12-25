import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CLOUD_PROVIDER_KEYS, CLOUD_PROVIDER_META } from '../config/providers'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection, CloudStorageProvider, CloudStorageStats } from '../types'

export function useCloudStorageOverview(connections: CloudConnection[]) {
  const { t } = useTranslation()

  const connectedProviders = useMemo(
    () =>
      connections
        .filter((c) => c.connected && CLOUD_PROVIDER_KEYS.has(c.provider))
        .map((c) => ({
          provider: c.provider as CloudStorageProvider,
          label: `${CLOUD_PROVIDER_META[c.provider as CloudStorageProvider].label}${c.account_username ? ` (${c.account_username})` : ''}`,
        })),
    [connections],
  )

  const [selectedProvider, setSelectedProvider] = useState<CloudStorageProvider | undefined>(undefined)
  const [stats, setStats] = useState<CloudStorageStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const effectiveProvider = useMemo(() => {
    if (selectedProvider && connectedProviders.some((p) => p.provider === selectedProvider)) {
      return selectedProvider
    }
    return connectedProviders[0]?.provider
  }, [connectedProviders, selectedProvider])

  const fetchStats = useCallback(
    async (provider: CloudStorageProvider, cursor?: string | null) => {
      const isAppend = Boolean(cursor)
      if (isAppend) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError(null)
      }
      try {
        const res = await cloudConnectionsApi.getStats(provider, cursor)
        if (isAppend) {
          setStats((prev) => {
            if (!prev) return res
            const mergedFiles = [...prev.files, ...res.files]
            return {
              ...prev,
              used_bytes: prev.quota_bytes === null ? prev.used_bytes + res.used_bytes : prev.used_bytes,
              file_count: mergedFiles.length,
              truncated: res.truncated,
              next_cursor: res.next_cursor,
              files: mergedFiles,
            }
          })
        } else {
          setStats(res)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('cloudExplorer.overviewLoadError'))
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [t],
  )

  useEffect(() => {
    if (!effectiveProvider) return
    let active = true
    void Promise.resolve().then(async () => {
      if (active) await fetchStats(effectiveProvider)
    })
    return () => {
      active = false
    }
  }, [effectiveProvider, fetchStats])

  const filteredFiles = useMemo(() => {
    const files = stats?.files ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return files
    return files.filter(
      (f) => f.name.toLowerCase().includes(q) || f.object_key.toLowerCase().includes(q) || f.mime_type.toLowerCase().includes(q),
    )
  }, [stats, searchQuery])

  return {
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
  }
}
