import { useContext } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { useAsyncData } from '@/core/hooks/useAsyncData'
import { integrationConnectionApi } from '@/core/services/integrations/integrationConnectionApi'
import type { CloudStorageProvider } from '@/core/types/integration'

export function useCloudStorageProviders() {
  const user = useContext(AuthContext)?.user ?? null

  const { data: providers, loading, refresh } = useAsyncData<CloudStorageProvider[]>({
    enabled: Boolean(user),
    initialData: [],
    fetcher: async (signal) => {
      const status = await integrationConnectionApi.getStatus(undefined, signal)
      return (status.connections ?? [])
        .map((c) => c.provider)
        .filter((p): p is CloudStorageProvider => p === 'aws_s3' || p === 'cloudinary')
    },
  })

  return {
    isAuthenticated: Boolean(user),
    providers: user ? providers : [],
    loading,
    refresh,
  }
}
