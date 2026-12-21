import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { environmentApi } from '../services/environmentApi'
import {
  activateCloudEnvironment,
  removeCloudEnvironment,
  setCloudEnvironments,
} from '../store/apiClientSlice'
import { fetchEnvironmentsList, saveEnvironmentProfile } from '../store/apiClientThunks'
import type { ApiEnvVar, ApiEnvironmentProfile } from '../types/apiClient'
import { loadEnvProfiles, saveEnvProfiles } from '../utils/collectionsStorage'

export function useEnvironments() {
  const isAuthenticated = Boolean(useContext(AuthContext)?.user)
  const dispatch = useAppDispatch()
  const cloudProfiles = useAppSelector((s) => s.apiClient?.environments ?? [])
  const [guestProfiles, setGuestProfiles] = useState<ApiEnvironmentProfile[]>(() => loadEnvProfiles())

  const profiles = isAuthenticated ? cloudProfiles : guestProfiles
  const activeProfile =
    profiles.find((p) => p.isActive) ??
    profiles[0] ??
    { id: 'none', name: 'Default', variables: [], isActive: true }

  useEffect(() => {
    if (!isAuthenticated) return
    void dispatch(fetchEnvironmentsList())
  }, [dispatch, isAuthenticated])

  const updateGuest = (next: ApiEnvironmentProfile[]) => {
    setGuestProfiles(next)
    saveEnvProfiles(next)
  }

  const createProfile = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void dispatch(saveEnvironmentProfile({ name: trimmed, variables: [], isActive: true }))
      return
    }
    const created: ApiEnvironmentProfile = { id: `env-${Date.now()}`, name: trimmed, variables: [], isActive: true }
    updateGuest([...guestProfiles.map((p) => ({ ...p, isActive: false })), created])
  }

  const activateProfile = (id: string) => {
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.activate(Number(id))
      dispatch(activateCloudEnvironment(id))
      return
    }
    updateGuest(guestProfiles.map((p) => ({ ...p, isActive: p.id === id })))
  }

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) return
    if (isAuthenticated && /^\d+$/.test(id)) {
      void environmentApi.remove(Number(id))
      dispatch(removeCloudEnvironment(id))
      return
    }
    const filtered = guestProfiles.filter((p) => p.id !== id)
    if (!filtered.some((p) => p.isActive) && filtered[0]) {
      filtered[0] = { ...filtered[0], isActive: true }
    }
    updateGuest(filtered)
  }

  const updateActiveVariables = (variables: ApiEnvVar[]) => {
    if (isAuthenticated && /^\d+$/.test(activeProfile.id)) {
      dispatch(setCloudEnvironments(cloudProfiles.map((p) => (p.id === activeProfile.id ? { ...p, variables } : p))))
      void dispatch(saveEnvironmentProfile({
        id: Number(activeProfile.id),
        name: activeProfile.name,
        variables,
        isActive: activeProfile.isActive,
      }))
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
