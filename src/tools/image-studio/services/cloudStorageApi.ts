import axios from 'axios'
import { authHttp } from '@/core/services/auth/authApi'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export interface SavedCloudImageItem {
  id: number
  provider: CloudStorageProvider
  bucket: string
  object_key: string
  url: string
  filename: string
  mime_type: string
  size_bytes: number
  width: number | null
  height: number | null
  created_at: string
}

interface PresignPayload {
  method: 'PUT' | 'POST'
  upload_url: string
  headers: Record<string, string>
  fields: Record<string, string>
  bucket: string
  object_key: string
  final_url: string
  expires_in: number
}

export interface CloudUploadDimensions {
  width?: number
  height?: number
}

export const cloudStorageApi = {
  async listImages(provider?: CloudStorageProvider): Promise<SavedCloudImageItem[]> {
    const res = await authHttp.get<ApiEnvelope<SavedCloudImageItem[]>>('/integrations/cloud-storage/images', {
      params: provider ? { provider } : undefined,
    })
    return res.data.data
  },

  async deleteImage(id: number, deleteRemote = true): Promise<void> {
    await authHttp.post('/integrations/cloud-storage/destroy', { id, delete_remote: deleteRemote })
  },

  async bulkDeleteImages(ids: number[], deleteRemote = true): Promise<number> {
    const res = await authHttp.post<ApiEnvelope<{ deleted: number }>>('/integrations/cloud-storage/bulk-destroy', {
      ids,
      delete_remote: deleteRemote,
    })
    return res.data.data.deleted
  },

  async uploadDirectToCloud(
    file: File | Blob,
    filename: string,
    provider: CloudStorageProvider,
    dims?: CloudUploadDimensions,
    onProgress?: (percent: number) => void,
  ): Promise<SavedCloudImageItem> {
    const mimeType = file.type || 'image/png'
    const presignRes = await authHttp.post<ApiEnvelope<PresignPayload>>('/integrations/cloud-storage/presign', {
      provider,
      filename,
      mime_type: mimeType,
      size_bytes: file.size,
    })
    const target = presignRes.data.data

    let objectKey = target.object_key
    let url = target.final_url
    let sizeBytes = file.size

    if (target.method === 'PUT') {
      await axios.put(target.upload_url, file, {
        headers: target.headers,
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 90)))
          }
        },
      })
    } else {
      const form = new FormData()
      for (const [k, v] of Object.entries(target.fields)) {
        form.append(k, v)
      }
      form.append('file', file, filename)
      const cloudRes = await axios.post<{ public_id?: string; secure_url?: string; url?: string; bytes?: number }>(
        target.upload_url,
        form,
        {
          onUploadProgress: (evt) => {
            if (onProgress && evt.total) {
              onProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 90)))
            }
          },
        },
      )
      objectKey = cloudRes.data.public_id || objectKey
      url = cloudRes.data.secure_url || cloudRes.data.url || url
      sizeBytes = cloudRes.data.bytes || sizeBytes
    }

    onProgress?.(98)
    const confirmRes = await authHttp.post<ApiEnvelope<SavedCloudImageItem>>('/integrations/cloud-storage/confirm', {
      provider,
      bucket: target.bucket,
      object_key: objectKey,
      url,
      filename,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      ...(dims?.width ? { width: dims.width } : {}),
      ...(dims?.height ? { height: dims.height } : {}),
    })
    onProgress?.(100)
    return confirmRes.data.data
  },
}
