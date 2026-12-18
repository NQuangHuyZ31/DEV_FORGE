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
      const [deploys, envs] = await Promise.all([
        deployApi.listDeployments(targetProvider, projectId),
        deployApi.listEnvVars(targetProvider, projectId),
      ])
      setDeployments(deploys)
      setEnvVars(envs)
    } catch {
      setDeployments([])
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
        const [deploys, envs] = await Promise.all([
          deployApi.listDeployments(provider, selectedProject),
          deployApi.listEnvVars(provider, selectedProject),
        ])
        if (active) {
          setDeployments(deploys)
          setEnvVars(envs)
        }
      } catch {
        if (active) {
          setDeployments([])
          setEnvVars([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void run()
    return () => { active = false }
  }, [user, activeConnection, provider, selectedProject])

  const handleSetProvider = (next: DeployProvider) => {
    setProvider(next)
    setProjects([])
    setSelectedProject('')
    setDeployments([])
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
    envVars,
    loading,
    projectsLoading,
    refreshConnections,
    reloadProjectData: () => loadProjectData(provider, selectedProject),
  }
}
