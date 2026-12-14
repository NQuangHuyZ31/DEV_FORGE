import { describe, it, expect } from 'vitest'
import type { HttpRequest } from '@/core/types/http'
import { generateRequestSnippet, parseCurlCommand } from '../utils/curlParser'
import { resolveRequestWithEnv } from '../utils/envResolver'
import { createFolderInStore, upsertRequestInStore } from '../utils/collectionsStorage'

describe('API Client Utilities', () => {
  it('parses cURL command with method, headers, and JSON body', () => {
    const parsed = parseCurlCommand(
      `curl -X PUT 'https://api.devforge.dev/items/1' -H 'Authorization: Bearer tok' -d '{"name":"Alpha"}'`,
    )
    expect(parsed.method).toBe('PUT')
    expect(parsed.url).toBe('https://api.devforge.dev/items/1')
    expect(parsed.headers).toHaveLength(1)
    expect(parsed.headers[0]).toMatchObject({ key: 'Authorization', value: 'Bearer tok' })
    expect(parsed.bodyContent).toBe('{"name":"Alpha"}')
  })

  it('generates cURL, Fetch, Axios, and PHP snippets', () => {
    const req: HttpRequest = {
      url: 'https://api.devforge.dev/users',
      method: 'POST',
      params: [],
      headers: [{ id: '1', key: 'Content-Type', value: 'application/json', enabled: true }],
      bodyType: 'json',
      bodyContent: '{"a":1}',
      auth: { type: 'none' },
    }
    expect(generateRequestSnippet('curl', req)).toContain('curl -X POST')
    expect(generateRequestSnippet('fetch', req)).toContain('await fetch(')
    expect(generateRequestSnippet('axios', req)).toContain('await axios(')
    expect(generateRequestSnippet('php', req)).toContain('Http::withHeaders')
  })

  it('resolves {{variable}} placeholders in URL, headers, body, and auth', () => {
    const req: HttpRequest = {
      url: '{{baseUrl}}/users',
      method: 'GET',
      params: [],
      headers: [{ id: '1', key: 'X-Env', value: '{{env}}', enabled: true }],
      bodyType: 'none',
      bodyContent: '',
      auth: { type: 'bearer', token: '{{token}}' },
    }
    const resolved = resolveRequestWithEnv(req, [
      { id: '1', key: 'baseUrl', value: 'https://api.example.com', enabled: true },
      { id: '2', key: 'env', value: 'prod', enabled: true },
      { id: '3', key: 'token', value: 'secret123', enabled: false },
    ])
    expect(resolved.url).toBe('https://api.example.com/users')
    expect(resolved.headers[0].value).toBe('prod')
    expect(resolved.auth.token).toBe('{{token}}')
  })

  it('creates folders and saves/updates requests in collection store', () => {
    const base = { folders: [{ id: 'default', name: 'General', createdAt: '' }], requests: [] }
    const withFolder = createFolderInStore(base, 'Auth APIs')
    expect(withFolder.folders).toHaveLength(2)

    const req: HttpRequest = { url: 'https://a.test', method: 'GET', params: [], headers: [], bodyType: 'none', bodyContent: '', auth: { type: 'none' } }
    const { store, savedId } = upsertRequestInStore(withFolder, {
      name: 'Login',
      folderId: withFolder.folders[1].id,
      request: req,
    })
    expect(store.requests).toHaveLength(1)
    expect(store.requests[0].id).toBe(savedId)
  })
})
