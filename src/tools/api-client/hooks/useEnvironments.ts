import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { environmentApi } from '../services/environmentApi'
import type { ApiEnvVar, ApiEnvironmentProfile } from '../types/apiClient'
import { loadEnvProfiles, saveEnvProfiles } from '../utils/collectionsStorage'

export function useEnvironments() {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [guestProfiles, setGuestProfiles] = useState<ApiEnvironmentProfile[]>(() => loadEnvProfiles())
  const [cloudProfiles, setCloudProfiles] = useState<ApiEnvironmentProfile[]>([])

  const profiles = isAuthenticated ? cloudProfiles : guestProfiles
  const activeProfile = profiles.find((p) => p.isActive) ?? profiles[0] ?? { id: 'none', name: 'Default', variables: [], isActive: true }

  const updateGuest = (next: ApiEnvironmentProfile[]) => {
    setGuestProfiles(next)
    saveEnvProfiles(next)
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void environmentApi
      .list()
      .then((remote) => {
        if (active) setCloudProfiles(remote)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const createProfile = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void environmentApi.save({ name: trimmed, variables: [], isActive: true }).then((saved) => {
        setCloudProfiles((prev) => [...prev.map((p) => ({ ...p, isActive: false })), saved])
      })
      return
    }
    const created: ApiEnvironmentProfile = { id: `env-${Date.now()}`, name: trimmed, variables: [], isActive: true }
    updateGuest([...guestProfiles.map((p) => ({ ...p, isActive: false })), created])
  }

  const activateProfile = (id: string) => {
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.activate(Number(id))
      setCloudProfiles((prev) => prev.map((p) => ({ ...p, isActive: p.id === id })))
      return
    }
    updateGuest(guestProfiles.map((p) => ({ ...p, isActive: p.id === id })))
  }

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) return
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.remove(Number(id))
      setCloudProfiles((prev) => {
        const filtered = prev.filter((p) => p.id !== id)
        if (!filtered.some((p) => p.isActive) && filtered[0]) filtered[0] = { ...filtered[0], isActive: true }
        return filtered
      })
      return
    }
    const filtered = guestProfiles.filter((p) => p.id !== id)
    if (!filtered.some((p) => p.isActive) && filtered[0]) filtered[0] = { ...filtered[0], isActive: true }
    updateGuest(filtered)
  }

  const updateActiveVariables = (variables: ApiEnvVar[]) => {
    if (isAuthenticated && /^\d+$/.test(activeProfile.id)) {
      setCloudProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, variables } : p)))
      void environmentApi.save({ id: Number(activeProfile.id), name: activeProfile.name, variables, isActive: activeProfile.isActive })
      return
    }
    updateGuest(guestProfiles.map((p) => (p.id === activeProfile.id ? { ...p, variables } : p)))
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
