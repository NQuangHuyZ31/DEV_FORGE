import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type {
  CloudBrowseResult,
  CloudConnection,
  CloudRemoteFile,
  CloudStorageProvider,
  CloudStorageStats,
  CloudSyncResult,
  CloudTransferResult,
  ConnectCloudPayload,
} from '../types'

const CLOUD_TRANSFER_TIMEOUT_MS = 60_000

export const cloudConnectionsApi = {
  async listConnections(): Promise<CloudConnection[]> {
    const res = await authHttp.get<ApiEnvelope<{ connections: CloudConnection[] }>>('/integrations/integration/status')
    return res.data.data.connections
  },

  async connect(provider: CloudStorageProvider, payload: ConnectCloudPayload): Promise<CloudConnection> {
    const res = await authHttp.post<ApiEnvelope<CloudConnection>>('/integrations/integration/connect', {
      provider,
      ...payload,
    })
    return res.data.data
  },

  async disconnect(provider: CloudStorageProvider): Promise<void> {
    await authHttp.post('/integrations/integration/disconnect', { provider })
  },

  async browse(provider: CloudStorageProvider, folder = ''): Promise<CloudBrowseResult> {
    const res = await authHttp.post<ApiEnvelope<CloudBrowseResult>>(
      '/integrations/cloud-storage/browse',
      { provider, folder },
      { timeout: 30_000 },
    )
    return res.data.data
  },

  async transfer(payload: {
    source_provider: CloudStorageProvider
    target_provider: CloudStorageProvider
    target_folder: string
    mode: 'copy' | 'move'
    items: Array<Pick<CloudRemoteFile, 'object_key' | 'name' | 'url' | 'mime_type'>>
  }): Promise<CloudTransferResult> {
    const res = await authHttp.post<ApiEnvelope<CloudTransferResult>>('/integrations/cloud-storage/transfer', payload, {
      timeout: CLOUD_TRANSFER_TIMEOUT_MS,
    })
    return res.data.data
  },

  async sync(payload: {
    source_provider: CloudStorageProvider
    source_folder: string
    target_provider: CloudStorageProvider
    target_folder: string
  }): Promise<CloudSyncResult> {
    const res = await authHttp.post<ApiEnvelope<CloudSyncResult>>('/integrations/cloud-storage/sync', payload, {
      timeout: CLOUD_TRANSFER_TIMEOUT_MS,
    })
    return res.data.data
  },

  async deleteRemote(provider: CloudStorageProvider, objectKey: string): Promise<void> {
    await authHttp.post('/integrations/cloud-storage/delete-remote', { provider, object_key: objectKey })
  },

  async createFolder(provider: CloudStorageProvider, folder: string): Promise<void> {
    await authHttp.post('/integrations/cloud-storage/create-folder', { provider, folder })
  },

  async deleteFolder(provider: CloudStorageProvider, folder: string): Promise<void> {
    await authHttp.post('/integrations/cloud-storage/delete-folder', { provider, folder })
  },

  async renameFile(
    provider: CloudStorageProvider,
    objectKey: string,
    newName: string,
  ): Promise<{ object_key: string; name: string; url: string }> {
    const res = await authHttp.post<ApiEnvelope<{ object_key: string; name: string; url: string }>>(
      '/integrations/cloud-storage/rename-file',
      { provider, object_key: objectKey, new_name: newName },
    )
    return res.data.data
  },

  async presign(payload: {
    provider: CloudStorageProvider
    filename: string
    mime_type: string
    size_bytes: number
    folder?: string
  }): Promise<{
    method: string
    upload_url: string
    headers: Record<string, string>
    fields: Record<string, string>
    bucket: string
    object_key: string
    final_url: string
  }> {
    const res = await authHttp.post<
      ApiEnvelope<{
        method: string
        upload_url: string
        headers: Record<string, string>
        fields: Record<string, string>
        bucket: string
        object_key: string
        final_url: string
      }>
    >('/integrations/cloud-storage/presign', payload)
    return res.data.data
  },

  async confirm(payload: {
    provider: CloudStorageProvider
    bucket: string
    object_key: string
    url: string
    filename: string
    mime_type: string
    size_bytes: number
  }): Promise<void> {
    await authHttp.post('/integrations/cloud-storage/confirm', payload)
  },

  async getStats(provider: CloudStorageProvider, cursor?: string | null): Promise<CloudStorageStats> {
    const res = await authHttp.get<ApiEnvelope<CloudStorageStats>>('/integrations/cloud-storage/stats', {
      params: cursor ? { provider, cursor } : { provider },
      timeout: 30_000,
    })
    return res.data.data
  },
}
