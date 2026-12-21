import type { AuthConfig, BodyType, HttpRequest, KeyValuePair } from '@/core/types/http'
import { prepareBody } from './request-body'

export { prepareBody }

export interface BuildRequestResult {
  fullUrl: string
  headers: Record<string, string>
  body?: string | FormData | File
  error?: string
}

export function validateUrl(rawUrl: string): { isValid: boolean; urlObj?: URL; error?: string } {
  if (!rawUrl || rawUrl.trim() === '') return { isValid: false, error: 'URL cannot be empty' }
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        isValid: false,
        error: `Unsupported protocol "${parsed.protocol}". Only "http:" and "https:" are supported.`,
      }
    }
    return { isValid: true, urlObj: parsed }
  } catch {
    return {
      isValid: false,
      error: 'Invalid URL format. Please provide a valid full URL including protocol (e.g. https://api.example.com)',
    }
  }
}

export function buildFullUrl(rawUrl: string, params: KeyValuePair[], auth?: AuthConfig): { fullUrl: string; error?: string } {
  const validation = validateUrl(rawUrl)
  if (!validation.isValid || !validation.urlObj) return { fullUrl: '', error: validation.error }

  const urlObj = new URL(validation.urlObj.toString())
  for (const p of params) {
    if (p.enabled && p.key.trim()) urlObj.searchParams.append(p.key.trim(), p.value)
  }

  if (auth?.type === 'apikey' && auth.apiKeyLocation === 'query' && auth.apiKeyName?.trim() && auth.apiKeyValue) {
    urlObj.searchParams.set(auth.apiKeyName.trim(), auth.apiKeyValue)
  }
  return { fullUrl: urlObj.toString() }
}

const CONTENT_TYPE_MAP: Partial<Record<BodyType, string>> = {
  json: 'application/json; charset=utf-8',
  text: 'text/plain; charset=utf-8',
  urlencoded: 'application/x-www-form-urlencoded; charset=utf-8',
}

export function buildHeaders(
  headers: KeyValuePair[],
  auth?: AuthConfig,
  bodyType: BodyType = 'none',
  hasBody: boolean = bodyType !== 'none',
  binaryMimeType?: string,
): Record<string, string> {
  const result: Record<string, string> = {}
  for (const h of headers) {
    if (h.enabled && h.key.trim()) result[h.key.trim()] = h.value
  }

  const hasContentType = Object.keys(result).some((k) => k.toLowerCase() === 'content-type')
  if (!hasContentType && hasBody) {
    const autoType = bodyType === 'binary' ? (binaryMimeType || 'application/octet-stream') : CONTENT_TYPE_MAP[bodyType]
    if (autoType) result['Content-Type'] = autoType
  }

  if (auth?.type === 'bearer' && auth.token?.trim()) {
    result['Authorization'] = `Bearer ${auth.token.trim()}`
  } else if (auth?.type === 'apikey' && auth.apiKeyLocation === 'header' && auth.apiKeyName?.trim() && auth.apiKeyValue) {
    result[auth.apiKeyName.trim()] = auth.apiKeyValue
  }
  return result
}

export function buildRequest(req: HttpRequest): BuildRequestResult {
  const urlRes = buildFullUrl(req.url, req.params, req.auth)
  if (urlRes.error) return { fullUrl: '', headers: {}, error: urlRes.error }

  const bodyRes = prepareBody(req.bodyType, req.bodyContent, req.method, req.formData, req.binaryFile)
  if (bodyRes.error) return { fullUrl: urlRes.fullUrl, headers: {}, error: bodyRes.error }

  const hasBody = Boolean(bodyRes.body && req.method !== 'GET')
  const headers = buildHeaders(req.headers, req.auth, req.bodyType, hasBody, req.binaryFile?.type)
  return { fullUrl: urlRes.fullUrl, headers, body: bodyRes.body }
}
