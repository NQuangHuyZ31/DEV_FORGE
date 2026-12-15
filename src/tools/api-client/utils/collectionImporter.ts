import type { HttpMethod, HttpRequest, KeyValuePair } from '@/core/types/http'
import type { ApiCollectionStore, ApiFolder, SavedApiRequest } from '../types/apiClient'

interface PostmanItem {
  name?: string
  item?: PostmanItem[]
  request?: {
    method?: string
    url?: string | { raw?: string }
    header?: Array<{ key?: string; value?: string; disabled?: boolean }>
    body?: { mode?: string; raw?: string }
  }
}

const VALID_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

function toMethod(raw?: string): HttpMethod {
  const m = (raw ?? 'GET').toUpperCase() as HttpMethod
  return VALID_METHODS.includes(m) ? m : 'GET'
}

export function parseCollectionImport(rawJson: string): ApiCollectionStore | null {
  try {
    const parsed = JSON.parse(rawJson) as { folders?: ApiFolder[]; requests?: SavedApiRequest[]; info?: { name?: string }; item?: PostmanItem[] }
    if (Array.isArray(parsed.folders) && Array.isArray(parsed.requests)) {
      return { folders: parsed.folders, requests: parsed.requests }
    }
    if (!Array.isArray(parsed.item)) return null

    const folders: ApiFolder[] = []
    const requests: SavedApiRequest[] = []
    let counter = 1
    const rootId = `imp-fld-${counter++}`
    folders.push({ id: rootId, name: parsed.info?.name?.trim() || 'Imported Collection', parentId: null, createdAt: new Date().toISOString() })

    const walk = (items: PostmanItem[], parentFolderId: string) => {
      for (const entry of items) {
        if (Array.isArray(entry.item)) {
          const fldId = `imp-fld-${counter++}`
          folders.push({ id: fldId, name: entry.name?.trim() || 'Folder', parentId: parentFolderId, createdAt: new Date().toISOString() })
          walk(entry.item, fldId)
        } else if (entry.request) {
          const rawUrl = typeof entry.request.url === 'string' ? entry.request.url : (entry.request.url?.raw ?? '')
          const headers: KeyValuePair[] = (entry.request.header ?? []).map((h, idx) => ({
            id: `imp-hdr-${counter}-${idx}`,
            key: h.key ?? '',
            value: h.value ?? '',
            enabled: !h.disabled,
          }))
          const bodyContent = entry.request.body?.raw ?? ''
          const req: HttpRequest = {
            method: toMethod(entry.request.method),
            url: rawUrl,
            params: [],
            headers,
            bodyType: bodyContent ? 'json' : 'none',
            bodyContent,
            auth: { type: 'none' },
          }
          requests.push({
            id: `imp-req-${counter++}`,
            name: entry.name?.trim() || rawUrl || 'Imported Request',
            folderId: parentFolderId,
            request: req,
            updatedAt: new Date().toISOString(),
          })
        }
      }
    }

    walk(parsed.item, rootId)
    return { folders, requests }
  } catch {
    return null
  }
}
