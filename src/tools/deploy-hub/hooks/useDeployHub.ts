import { useCallback, useState } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { useAsyncData } from '@/core/hooks/useAsyncData'
import { deployApi } from '../services/deployApi'
import type { DeployConnection, DeployEnvVar, DeploymentItem, DeployProject, DeployProvider } from '../types/deploy'

interface ProjectData {
  deployments: DeploymentItem[]
  nextCursor: string | null
  hasMore: boolean
  envVars: DeployEnvVar[]
}

const EMPTY_PROJECT_DATA: ProjectData = {
  deployments: [],
  nextCursor: null,
  hasMore: false,
  envVars: [],
}

export function useDeployHub() {
  const { user } = useAuth()
  const [provider, setProvider] = useState<DeployProvider>('vercel')
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [loadingMore, setLoadingMore] = useState(false)

  const { data: connections, refresh: refreshConnections } = useAsyncData<DeployConnection[]>({
    enabled: Boolean(user),
    initialData: [],
    fetcher: () => deployApi.getConnections(),
  })

  const activeConnection = connections.find((c) => c.provider === provider) ?? null

  const { data: projects, loading: projectsLoading } = useAsyncData<DeployProject[]>({
    enabled: Boolean(user && activeConnection),
    initialData: [],
    deps: [provider, activeConnection?.provider],
    fetcher: () => deployApi.listProjects(provider),
  })

  const effectiveProject = projects.some((p) => p.id === selectedProject)
    ? selectedProject
    : (projects[0]?.id ?? '')

  const {
    data: projectData,
    setData: setProjectData,
    loading,
    refresh: reloadProjectData,
  } = useAsyncData<ProjectData>({
    enabled: Boolean(user && activeConnection && effectiveProject),
    initialData: EMPTY_PROJECT_DATA,
    deps: [provider, effectiveProject, activeConnection?.provider],
    fetcher: async () => {
      const [deploysPage, envs] = await Promise.all([
        deployApi.listDeployments(provider, effectiveProject),
        deployApi.listEnvVars(provider, effectiveProject),
      ])
      return {
        deployments: deploysPage.items,
        nextCursor: deploysPage.next_cursor,
        hasMore: deploysPage.has_more,
        envVars: envs,
      }
    },
  })

  const loadMoreDeployments = useCallback(async () => {
    if (!user || !effectiveProject || !projectData.nextCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await deployApi.listDeployments(provider, effectiveProject, projectData.nextCursor)
      setProjectData((prev) => {
        const seen = new Set(prev.deployments.map((d) => d.id))
        const appended = page.items.filter((d) => !seen.has(d.id))
        return {
          ...prev,
          deployments: [...prev.deployments, ...appended],
          nextCursor: page.next_cursor,
          hasMore: page.has_more,
        }
      })
    } finally {
      setLoadingMore(false)
    }
  }, [user, provider, effectiveProject, projectData.nextCursor, loadingMore, setProjectData])

  const handleSetProvider = (next: DeployProvider) => {
    setProvider(next)
    setSelectedProject('')
    setProjectData(EMPTY_PROJECT_DATA)
  }

  return {
    user,
    provider,
    setProvider: handleSetProvider,
    connections,
    activeConnection,
    projects,
    selectedProject: effectiveProject,
    setSelectedProject,
    deployments: projectData.deployments,
    hasMore: projectData.hasMore,
    loadingMore,
    envVars: projectData.envVars,
    loading,
    projectsLoading,
    refreshConnections,
    reloadProjectData,
    loadMoreDeployments,
  }
}
