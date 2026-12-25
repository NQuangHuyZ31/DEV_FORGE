import { cloudConnectionsApi } from './cloudConnectionsApi'
import type { CloudRemoteFile, CloudStorageProvider } from '../types'

async function tryDirectBrowserTransfer(
  sourceProvider: CloudStorageProvider,
  targetProvider: CloudStorageProvider,
  targetFolder: string,
  mode: 'copy' | 'move',
  item: CloudRemoteFile,
): Promise<void> {
  if (!item.url) {
    throw new Error('Missing source URL for direct transfer')
  }

  const srcResp = await fetch(item.url)
  if (!srcResp.ok) {
    throw new Error(`HTTP ${srcResp.status}`)
  }
  const blob = await srcResp.blob()
  const mimeType = blob.type || item.mime_type || 'application/octet-stream'
  const sizeBytes = blob.size || item.size_bytes || 1

  const presigned = await cloudConnectionsApi.presign({
    provider: targetProvider,
    filename: item.name,
    mime_type: mimeType,
    size_bytes: sizeBytes,
    folder: targetFolder,
  })

  let finalKey = presigned.object_key
  let finalUrl = presigned.final_url

  if (presigned.method === 'PUT') {
    const putResp = await fetch(presigned.upload_url, {
      method: 'PUT',
      headers: presigned.headers,
      body: blob,
    })
    if (!putResp.ok) {
      throw new Error(`Direct upload failed (${putResp.status})`)
    }
    if (!finalKey) {
      try {
        const putJson = (await putResp.json()) as { id?: string; webViewLink?: string }
        if (putJson.id) {
          finalKey = putJson.id
          finalUrl = putJson.webViewLink ?? `https://drive.google.com/uc?id=${putJson.id}`
        }
      } catch {
        // Ignore empty PUT response (S3)
      }
    }
  } else {
    const form = new FormData()
    Object.entries(presigned.fields).forEach(([k, v]) => form.append(k, v))
    form.append('file', blob, item.name)
    const postResp = await fetch(presigned.upload_url, { method: 'POST', body: form })
    if (!postResp.ok) {
      throw new Error(`Direct upload failed (${postResp.status})`)
    }
    const uploaded = (await postResp.json()) as { public_id?: string; secure_url?: string; url?: string }
    finalKey = uploaded.public_id ?? finalKey
    finalUrl = uploaded.secure_url ?? uploaded.url ?? finalUrl
  }

  await cloudConnectionsApi.confirm({
    provider: targetProvider,
    bucket: presigned.bucket,
    object_key: finalKey,
    url: finalUrl,
    filename: item.name,
    mime_type: mimeType,
    size_bytes: sizeBytes,
  })

  if (mode === 'move') {
    await cloudConnectionsApi.deleteRemote(sourceProvider, item.object_key)
  }
}

export async function transferFilesClientFirst(params: {
  sourceProvider: CloudStorageProvider
  targetProvider: CloudStorageProvider
  targetFolder: string
  mode: 'copy' | 'move'
  items: CloudRemoteFile[]
  onProgress?: (done: number, total: number) => void
}): Promise<{ transferred: number; failed: number; errors: string[] }> {
  const { sourceProvider, targetProvider, targetFolder, mode, items, onProgress } = params
  let transferred = 0
  let failed = 0
  const errors: string[] = []

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    try {
      await tryDirectBrowserTransfer(sourceProvider, targetProvider, targetFolder, mode, item)
      transferred++
    } catch {
      try {
        const res = await cloudConnectionsApi.transfer({
          source_provider: sourceProvider,
          target_provider: targetProvider,
          target_folder: targetFolder,
          mode,
          items: [item],
        })
        transferred += res.transferred
        failed += res.failed
        if (res.errors?.length) errors.push(...res.errors)
      } catch (err) {
        failed++
        if (errors.length < 5) {
          errors.push(`${item.name}: ${err instanceof Error ? err.message : 'Transfer failed'}`)
        }
      }
    }
    onProgress?.(i + 1, items.length)
  }

  return { transferred, failed, errors }
}
