import { useCallback, useEffect } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import {
  removeDeploymentsByIds,
  resetDeployHub,
  setDeployFilters,
  setDeployProvider,
  setSelectedDeployProject,
} from '../store/deployHubSlice'
import {
  fetchDeployConnections,
  fetchDeployProjectData,
  fetchDeployProjects,
  fetchDeployUsage,
  fetchFilteredDeployments,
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
  const targetFilter = state?.targetFilter ?? 'all'
  const statusFilter = state?.statusFilter ?? 'all'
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
    await dispatch(fetchDeployProjectData({ provider, projectId: selectedProject, filters: { target: targetFilter, status: statusFilter } }))
  }, [dispatch, user, provider, selectedProject, targetFilter, statusFilter])

  useEffect(() => {
    if (!user || !activeConnection || !selectedProject) return
    void dispatch(fetchDeployProjectData({ provider, projectId: selectedProject, filters: { target: targetFilter, status: statusFilter } }))
  }, [dispatch, user, activeConnection, provider, selectedProject]) // eslint-disable-line react-hooks/exhaustive-deps

  const applyFilters = useCallback(async (next: { target?: string; status?: string }) => {
    const merged = { target: next.target ?? targetFilter, status: next.status ?? statusFilter }
    dispatch(setDeployFilters(merged))
    if (!user || !selectedProject) return
    await dispatch(fetchFilteredDeployments({ provider, projectId: selectedProject, filters: merged }))
  }, [dispatch, user, provider, selectedProject, targetFilter, statusFilter])

  const loadMoreDeployments = useCallback(async () => {
    if (!user || !selectedProject || !nextCursor || loadingMore) return
    await dispatch(fetchMoreDeployments({ provider, projectId: selectedProject, cursor: nextCursor, filters: { target: targetFilter, status: statusFilter } }))
  }, [dispatch, user, provider, selectedProject, nextCursor, loadingMore, targetFilter, statusFilter])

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
    targetFilter,
    statusFilter,
    applyFilters,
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
