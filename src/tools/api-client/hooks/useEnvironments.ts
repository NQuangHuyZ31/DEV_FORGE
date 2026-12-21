import { useCloudSyncStore } from '@/core/hooks/useCloudSyncStore'
import { environmentApi } from '../services/environmentApi'
import type { ApiEnvVar, ApiEnvironmentProfile } from '../types/apiClient'
import { loadEnvProfiles, saveEnvProfiles } from '../utils/collectionsStorage'

export function useEnvironments() {
  const {
    isAuthenticated,
    store: profiles,
    guestStore: guestProfiles,
    updateGuestStore,
    updateCloudStore,
  } = useCloudSyncStore<ApiEnvironmentProfile[]>({
    emptyCloudStore: [],
    loadGuestStore: loadEnvProfiles,
    saveGuestStore: saveEnvProfiles,
    fetchCloudStore: () => environmentApi.list(),
  })

  const activeProfile =
    profiles.find((p) => p.isActive) ??
    profiles[0] ??
    { id: 'none', name: 'Default', variables: [], isActive: true }

  const createProfile = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void environmentApi.save({ name: trimmed, variables: [], isActive: true }).then((saved) => {
        updateCloudStore((prev) => [...prev.map((p) => ({ ...p, isActive: false })), saved])
      })
      return
    }
    const created: ApiEnvironmentProfile = { id: `env-${Date.now()}`, name: trimmed, variables: [], isActive: true }
    updateGuestStore([...guestProfiles.map((p) => ({ ...p, isActive: false })), created])
  }

  const activateProfile = (id: string) => {
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.activate(Number(id))
      updateCloudStore((prev) => prev.map((p) => ({ ...p, isActive: p.id === id })))
      return
    }
    updateGuestStore(guestProfiles.map((p) => ({ ...p, isActive: p.id === id })))
  }

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) return
    const removeFromList = (list: ApiEnvironmentProfile[]) => {
      const filtered = list.filter((p) => p.id !== id)
      if (!filtered.some((p) => p.isActive) && filtered[0]) {
        filtered[0] = { ...filtered[0], isActive: true }
      }
      return filtered
    }
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.remove(Number(id))
      updateCloudStore(removeFromList)
      return
    }
    updateGuestStore(removeFromList(guestProfiles))
  }

  const updateActiveVariables = (variables: ApiEnvVar[]) => {
    if (isAuthenticated && /^\d+$/.test(activeProfile.id)) {
      updateCloudStore((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, variables } : p)))
      void environmentApi.save({
        id: Number(activeProfile.id),
        name: activeProfile.name,
        variables,
        isActive: activeProfile.isActive,
      })
      return
    }
    updateGuestStore(guestProfiles.map((p) => (p.id === activeProfile.id ? { ...p, variables } : p)))
  }

  return {
    profiles,
    activeProfile,
    envVars: activeProfile.variables,
    syncMode: isAuthenticated ? ('cloud' as const) : ('local' as const),
    createProfile,
    activateProfile,
    deleteProfile,
    updateActiveVariables,
  }
}
