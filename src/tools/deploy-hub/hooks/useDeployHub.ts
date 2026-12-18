import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { deployApi } from '../services/deployApi'
import type { DeployConnection, DeployEnvVar, DeploymentItem, DeployProject, DeployProvider } from '../types/deploy'

export function useDeployHub() {
  const { user } = useAuth()
  const [provider, setProvider] = useState<DeployProvider>('vercel')
  const [connections, setConnections] = useState<DeployConnection[]>([])
  const [projects, setProjects] = useState<DeployProject[]>([])
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [deployments, setDeployments] = useState<DeploymentItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [envVars, setEnvVars] = useState<DeployEnvVar[]>([])
  const [loading, setLoading] = useState(false)
  const [projectsLoading, setProjectsLoading] = useState(false)

  const activeConnection = connections.find((c) => c.provider === provider) ?? null

  const refreshConnections = useCallback(async () => {
    if (!user) {
      setConnections([])
      return
    }
    try {
      setConnections(await deployApi.getConnections())
    } catch {
      setConnections([])
    }
  }, [user])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!user) return
      try {
        const list = await deployApi.getConnections()
        if (active) setConnections(list)
      } catch {
        if (active) setConnections([])
      }
    }
    void run()
    return () => { active = false }
  }, [user])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!user || !activeConnection) return
      setProjectsLoading(true)
      try {
        const list = await deployApi.listProjects(provider)
        if (active) {
          setProjects(list)
          setSelectedProject(list[0]?.id ?? '')
        }
      } catch {
        if (active) {
          setProjects([])
          setSelectedProject('')
        }
      } finally {
        if (active) setProjectsLoading(false)
      }
    }
    void run()
    return () => { active = false }
  }, [user, activeConnection, provider])

  const loadProjectData = useCallback(async (targetProvider: DeployProvider, projectId: string) => {
    if (!user || !projectId) return
    setLoading(true)
    try {
      const [deploysPage, envs] = await Promise.all([
        deployApi.listDeployments(targetProvider, projectId),
        deployApi.listEnvVars(targetProvider, projectId),
      ])
      setDeployments(deploysPage.items)
      setNextCursor(deploysPage.next_cursor)
      setHasMore(deploysPage.has_more)
      setEnvVars(envs)
    } catch {
      setDeployments([])
      setNextCursor(null)
      setHasMore(false)
      setEnvVars([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!user || !activeConnection || !selectedProject) return
      setLoading(true)
      try {
        const [deploysPage, envs] = await Promise.all([
          deployApi.listDeployments(provider, selectedProject),
          deployApi.listEnvVars(provider, selectedProject),
        ])
        if (active) {
          setDeployments(deploysPage.items)
          setNextCursor(deploysPage.next_cursor)
          setHasMore(deploysPage.has_more)
          setEnvVars(envs)
        }
      } catch {
        if (active) {
          setDeployments([])
          setNextCursor(null)
          setHasMore(false)
          setEnvVars([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void run()
    return () => { active = false }
  }, [user, activeConnection, provider, selectedProject])

  const loadMoreDeployments = useCallback(async () => {
    if (!user || !selectedProject || !nextCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await deployApi.listDeployments(provider, selectedProject, nextCursor)
      setDeployments((prev) => {
        const seen = new Set(prev.map((d) => d.id))
        const appended = page.items.filter((d) => !seen.has(d.id))
        return [...prev, ...appended]
      })
      setNextCursor(page.next_cursor)
      setHasMore(page.has_more)
    } finally {
      setLoadingMore(false)
    }
  }, [user, provider, selectedProject, nextCursor, loadingMore])

  const handleSetProvider = (next: DeployProvider) => {
    setProvider(next)
    setProjects([])
    setSelectedProject('')
    setDeployments([])
    setNextCursor(null)
    setHasMore(false)
    setEnvVars([])
  }

  return {
    user,
    provider,
    setProvider: handleSetProvider,
    connections,
    activeConnection,
    projects,
    selectedProject,
    setSelectedProject,
    deployments,
    hasMore,
    loadingMore,
    envVars,
    loading,
    projectsLoading,
    refreshConnections,
    reloadProjectData: () => loadProjectData(provider, selectedProject),
    loadMoreDeployments,
  }
}
