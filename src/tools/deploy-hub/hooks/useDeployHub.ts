import { useCallback, useEffect } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import {
  removeDeploymentsByIds,
  resetDeployHub,
  setDeployProvider,
  setSelectedDeployProject,
} from '../store/deployHubSlice'
import {
  fetchDeployConnections,
  fetchDeployProjectData,
  fetchDeployProjects,
  fetchDeployUsage,
  fetchMoreDeployments,
} from '../store/deployHubThunks'
import type { DeployProvider } from '../types/deploy'

export function useDeployHub() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const state = useAppSelector((s) => s.deployHub)

  const provider = state?.provider ?? 'vercel'
  const connections = state?.connections ?? []
  const projects = state?.projects ?? []
  const selectedProject = state?.selectedProject ?? ''
  const nextCursor = state?.nextCursor ?? null
  const loadingMore = state?.loadingMore ?? false
  const activeConnection = connections.find((c) => c.provider === provider) ?? null

  const refreshConnections = useCallback(async () => {
    if (!user) {
      dispatch(resetDeployHub())
      return
    }
    await dispatch(fetchDeployConnections())
  }, [dispatch, user])

  useEffect(() => {
    if (!user) {
      dispatch(resetDeployHub())
      return
    }
    void dispatch(fetchDeployConnections())
  }, [dispatch, user])

  useEffect(() => {
    if (!user || !activeConnection) return
    void dispatch(fetchDeployProjects(provider))
    void dispatch(fetchDeployUsage(provider))
  }, [dispatch, user, activeConnection, provider])

  const reloadProjectData = useCallback(async () => {
    if (!user || !selectedProject) return
    await dispatch(fetchDeployProjectData({ provider, projectId: selectedProject }))
  }, [dispatch, user, provider, selectedProject])

  useEffect(() => {
    if (!user || !activeConnection || !selectedProject) return
    void dispatch(fetchDeployProjectData({ provider, projectId: selectedProject }))
  }, [dispatch, user, activeConnection, provider, selectedProject])

  const loadMoreDeployments = useCallback(async () => {
    if (!user || !selectedProject || !nextCursor || loadingMore) return
    await dispatch(fetchMoreDeployments({ provider, projectId: selectedProject, cursor: nextCursor }))
  }, [dispatch, user, provider, selectedProject, nextCursor, loadingMore])

  return {
    user,
    provider,
    setProvider: (next: DeployProvider) => dispatch(setDeployProvider(next)),
    connections,
    activeConnection,
    projects,
    selectedProject,
    setSelectedProject: (id: string) => dispatch(setSelectedDeployProject(id)),
    deployments: state?.deployments ?? [],
    hasMore: state?.hasMore ?? false,
    loadingMore,
    envVars: state?.envVars ?? [],
    projectSettings: state?.projectSettings ?? null,
    usage: state?.usage ?? null,
    loading: state?.loading ?? false,
    projectsLoading: state?.projectsLoading ?? false,
    refreshConnections,
    reloadProjectData,
    loadMoreDeployments,
    removeDeployments: (ids: string[]) => dispatch(removeDeploymentsByIds(ids)),
  }
}
