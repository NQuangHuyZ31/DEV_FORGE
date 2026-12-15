import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvVar, ApiEnvironmentProfile } from '../types/apiClient'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const environmentApi = {
  async list(): Promise<ApiEnvironmentProfile[]> {
    const res = await authHttp.get<ApiEnvelope<ApiEnvironmentProfile[]>>('/api-client/environment/index')
    return res.data.data
  },

  async save(payload: { id?: number; name: string; variables: ApiEnvVar[]; isActive?: boolean }): Promise<ApiEnvironmentProfile> {
    const res = await authHttp.post<ApiEnvelope<ApiEnvironmentProfile>>('/api-client/environment/save', {
      id: payload.id,
      name: payload.name,
      variables: payload.variables,
      is_active: payload.isActive ?? false,
    })
    return res.data.data
  },

  async activate(id: number): Promise<ApiEnvironmentProfile> {
    const res = await authHttp.post<ApiEnvelope<ApiEnvironmentProfile>>('/api-client/environment/activate', { id })
    return res.data.data
  },

  async remove(id: number): Promise<void> {
    await authHttp.post('/api-client/environment/delete', { id })
  },
}
