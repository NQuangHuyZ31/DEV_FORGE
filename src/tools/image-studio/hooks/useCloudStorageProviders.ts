import { useCallback, useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { authHttp } from '@/core/services/auth/authApi'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'

interface StatusConnection {
  provider: string
  connected: boolean
}

export function useCloudStorageProviders() {
  const user = useContext(AuthContext)?.user ?? null
  const [providers, setProviders] = useState<CloudStorageProvider[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) {
      setProviders([])
      return
    }
    setLoading(true)
    try {
      const res = await authHttp.get<{ data: { connections: StatusConnection[] } }>(
        '/integrations/integration/status',
      )
      const list = (res.data.data.connections ?? [])
        .map((c) => c.provider)
        .filter((p): p is CloudStorageProvider => p === 'aws_s3' || p === 'cloudinary')
      setProviders(list)
    } catch {
      setProviders([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let active = true
    void authHttp
      .get<{ data: { connections: StatusConnection[] } }>('/integrations/integration/status')
      .then((res) => {
        if (!active) return
        const list = (res.data.data.connections ?? [])
          .map((c) => c.provider)
          .filter((p): p is CloudStorageProvider => p === 'aws_s3' || p === 'cloudinary')
        setProviders(list)
      })
      .catch(() => {
        if (active) setProviders([])
      })
    return () => { active = false }
  }, [user])

  return {
    isAuthenticated: Boolean(user),
    providers: user ? providers : [],
    loading,
    refresh,
  }
}
