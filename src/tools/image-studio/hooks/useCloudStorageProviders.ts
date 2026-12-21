import { useCallback, useContext, useEffect } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { clearIntegrations } from '@/core/store/integrationSlice'
import { fetchIntegrationStatus } from '@/core/store/integrationThunks'
import type { CloudStorageProvider } from '@/core/types/integration'

export function useCloudStorageProviders() {
  const user = useContext(AuthContext)?.user ?? null
  const dispatch = useAppDispatch()
  const connections = useAppSelector((s) => s.integrations.connections)
  const loading = useAppSelector((s) => s.integrations.loading)

  const refresh = useCallback(async () => {
    if (!user) {
      dispatch(clearIntegrations())
      return
    }
    await dispatch(fetchIntegrationStatus(undefined))
  }, [dispatch, user])

  useEffect(() => {
    if (!user) return
    void dispatch(fetchIntegrationStatus(undefined))
  }, [dispatch, user])

  const providers = user
    ? connections
        .map((c) => c.provider)
        .filter((p): p is CloudStorageProvider => p === 'aws_s3' || p === 'cloudinary')
    : []

  return {
    isAuthenticated: Boolean(user),
    providers,
    loading,
    refresh,
  }
}
