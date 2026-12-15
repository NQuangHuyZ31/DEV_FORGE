import type { HttpRequest } from '@/core/types/http'
import type { ApiEnvVar } from '../types/apiClient'

function resolveDynamicToken(key: string): string | null {
  if (key === '$uuid') return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `uuid-${Date.now()}`
  if (key === '$timestamp') return String(Math.floor(Date.now() / 1000))
  if (key === '$isoDate') return new Date().toISOString()
  if (key === '$randomInt') return String(Math.floor(Math.random() * 10000))
  return null
}

export function interpolateEnvString(text: string, vars: ApiEnvVar[]): string {
  if (!text) return text
  const map = new Map<string, string>()
  for (const v of vars) {
    if (v.enabled && v.key.trim()) {
      map.set(v.key.trim(), v.value)
    }
  }
  return text.replace(/\{\{(\$?[a-zA-Z0-9_.-]+)\}\}/g, (full, key: string) => {
    if (key.startsWith('$')) {
      return resolveDynamicToken(key) ?? full
    }
    return map.has(key) ? (map.get(key) ?? '') : full
  })
}

export function resolveRequestWithEnv(req: HttpRequest, vars: ApiEnvVar[]): HttpRequest {
  return {
    ...req,
    url: interpolateEnvString(req.url, vars),
    params: req.params.map((p) => ({
      ...p,
      key: interpolateEnvString(p.key, vars),
      value: interpolateEnvString(p.value, vars),
    })),
    headers: req.headers.map((h) => ({
      ...h,
      key: interpolateEnvString(h.key, vars),
      value: interpolateEnvString(h.value, vars),
    })),
    bodyContent: interpolateEnvString(req.bodyContent, vars),
    auth: {
      ...req.auth,
      token: req.auth.token ? interpolateEnvString(req.auth.token, vars) : req.auth.token,
      apiKeyName: req.auth.apiKeyName ? interpolateEnvString(req.auth.apiKeyName, vars) : req.auth.apiKeyName,
      apiKeyValue: req.auth.apiKeyValue ? interpolateEnvString(req.auth.apiKeyValue, vars) : req.auth.apiKeyValue,
    },
  }
}
