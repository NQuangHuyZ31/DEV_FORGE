import { authHttp } from '@/core/services/auth/authApi'
import type { HttpRequest } from '@/core/types/http'
import type { ApiCollectionStore, ApiFolder, SavedApiRequest } from '../types/apiClient'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const collectionApi = {
  async getStore(): Promise<ApiCollectionStore> {
    const res = await authHttp.get<ApiEnvelope<ApiCollectionStore>>('/api-client/collection/index')
    return res.data.data
  },

  async createFolder(name: string, parentId?: number | null): Promise<ApiFolder> {
    const res = await authHttp.post<ApiEnvelope<ApiFolder>>('/api-client/collection/create-folder', {
      name,
      parent_id: parentId ?? null,
    })
    return res.data.data
  },

  async renameFolder(id: number, name: string): Promise<ApiFolder> {
    const res = await authHttp.post<ApiEnvelope<ApiFolder>>('/api-client/collection/rename-folder', { id, name })
    return res.data.data
  },

  async deleteFolder(id: number): Promise<void> {
    await authHttp.post('/api-client/collection/delete-folder', { id })
  },

  async saveRequest(payload: {
    id?: number
    folderId: number
    name: string
    request: HttpRequest
  }): Promise<SavedApiRequest> {
    const res = await authHttp.post<ApiEnvelope<SavedApiRequest>>('/api-client/collection/save-request', {
      id: payload.id,
      folder_id: payload.folderId,
      name: payload.name,
      method: payload.request.method,
      url: payload.request.url,
      payload: {
        params: payload.request.params,
        headers: payload.request.headers,
        bodyType: payload.request.bodyType,
        bodyContent: payload.request.bodyContent,
        auth: payload.request.auth,
        timeoutMs: payload.request.timeoutMs,
        useProxy: payload.request.useProxy,
      },
    })
    return res.data.data
  },

  async deleteRequest(id: number): Promise<void> {
    await authHttp.post('/api-client/collection/delete-request', { id })
  },
}
