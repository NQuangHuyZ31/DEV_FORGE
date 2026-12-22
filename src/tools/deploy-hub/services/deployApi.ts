import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type {
  ConnectDeployPayload,
  DeployConnection,
  DeployDeleteResult,
  DeployEnvVar,
  DeployLogLine,
  DeploymentsPage,
  DeployProject,
  DeployProjectSettings,
  DeployProvider,
  DeployUsage,
} from '../types/deploy'

export const deployApi = {
  async getConnections(): Promise<DeployConnection[]> {
    const res = await authHttp.get<ApiEnvelope<{ connections: DeployConnection[] }>>('/integrations/integration/status')
    const allowed = new Set<string>(['vercel', 'netlify', 'cloudflare_pages'])
    return res.data.data.connections.filter((c) => allowed.has(c.provider))
  },

  async connect(payload: ConnectDeployPayload): Promise<DeployConnection> {
    const res = await authHttp.post<ApiEnvelope<DeployConnection>>('/integrations/integration/connect', payload)
    return res.data.data
  },

  async disconnect(provider: DeployProvider): Promise<void> {
    await authHttp.post('/integrations/integration/disconnect', { provider })
  },

  async listProjects(provider: DeployProvider): Promise<DeployProject[]> {
    const res = await authHttp.get<ApiEnvelope<DeployProject[]>>('/integrations/deploy/projects', { params: { provider } })
    return res.data.data
  },

  async listDeployments(
    provider: DeployProvider,
    projectId: string,
    cursor?: string | null,
    filters?: { target?: string; status?: string },
  ): Promise<DeploymentsPage> {
    const params: Record<string, string> = { provider, project_id: projectId }
    if (cursor) params.cursor = cursor
    if (filters?.target && filters.target !== 'all') params.target = filters.target
    if (filters?.status && filters.status !== 'all') params.status = filters.status
    const res = await authHttp.get<ApiEnvelope<DeploymentsPage>>('/integrations/deploy/deployments', { params })
    return res.data.data
  },

  async getLogs(provider: DeployProvider, projectId: string, deploymentId: string): Promise<DeployLogLine[]> {
    const res = await authHttp.get<ApiEnvelope<DeployLogLine[]>>('/integrations/deploy/logs', {
      params: { provider, project_id: projectId, deployment_id: deploymentId },
    })
    return res.data.data
  },

  async redeploy(provider: DeployProvider, projectId: string, deploymentId: string): Promise<void> {
    await authHttp.post('/integrations/deploy/redeploy', {
      provider,
      project_id: projectId,
      deployment_id: deploymentId,
    })
  },

  async deleteDeployments(provider: DeployProvider, projectId: string, deploymentIds: string[]): Promise<DeployDeleteResult> {
    const res = await authHttp.post<ApiEnvelope<DeployDeleteResult>>('/integrations/deploy/delete', {
      provider,
      project_id: projectId,
      deployment_ids: deploymentIds,
    })
    return res.data.data
  },

  async listEnvVars(provider: DeployProvider, projectId: string): Promise<DeployEnvVar[]> {
    const res = await authHttp.get<ApiEnvelope<DeployEnvVar[]>>('/integrations/deploy/env', {
      params: { provider, project_id: projectId },
    })
    return res.data.data
  },

  async getProjectSettings(provider: DeployProvider, projectId: string): Promise<DeployProjectSettings> {
    const res = await authHttp.get<ApiEnvelope<DeployProjectSettings>>('/integrations/deploy/settings', {
      params: { provider, project_id: projectId },
    })
    return res.data.data
  },

  async getUsage(provider: DeployProvider): Promise<DeployUsage> {
    const res = await authHttp.get<ApiEnvelope<DeployUsage>>('/integrations/deploy/usage', {
      params: { provider },
    })
    return res.data.data
  },
}
