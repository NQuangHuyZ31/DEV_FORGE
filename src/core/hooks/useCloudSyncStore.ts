import { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'

interface UseCloudSyncStoreOptions<TStore> {
  emptyCloudStore: TStore
  loadGuestStore: () => TStore
  saveGuestStore: (store: TStore) => void
  fetchCloudStore: () => Promise<TStore>
}

/**
 * Shared hook isolating authenticated cloud state from guest localStorage state.
 */
export function useCloudSyncStore<TStore>({
  emptyCloudStore,
  loadGuestStore,
  saveGuestStore,
  fetchCloudStore,
}: UseCloudSyncStoreOptions<TStore>) {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [guestStore, setGuestStore] = useState<TStore>(() => loadGuestStore())
  const [cloudStore, setCloudStore] = useState<TStore | null>(null)
  const fetchRef = useRef(fetchCloudStore)

  useEffect(() => {
    fetchRef.current = fetchCloudStore
  })

  const store = isAuthenticated ? (cloudStore ?? emptyCloudStore) : guestStore

  const updateGuestStore = (next: TStore) => {
    setGuestStore(next)
    saveGuestStore(next)
  }

  const updateCloudStore = (updater: (prev: TStore) => TStore) => {
    setCloudStore((prev) => updater(prev ?? emptyCloudStore))
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void fetchRef
      .current()
      .then((remote) => {
        if (active) setCloudStore(remote)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  return {
    isAuthenticated,
    store,
    guestStore,
    updateGuestStore,
    updateCloudStore,
  }
}
