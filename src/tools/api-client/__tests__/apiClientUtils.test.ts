import { describe, it, expect } from 'vitest'
import type { HttpRequest, HttpResponse } from '@/core/types/http'
import { generateRequestSnippet, parseCurlCommand } from '../utils/curlParser'
import { resolveRequestWithEnv } from '../utils/envResolver'
import { createFolderInStore, upsertRequestInStore } from '../utils/collectionsStorage'
import { evaluateAssertions } from '../utils/assertionEvaluator'
import { formatFolderOptions, collectDescendantFolderIds } from '../utils/folderTree'
import { parseCollectionImport } from '../utils/collectionImporter'
import { interpolateEnvString } from '../utils/envResolver'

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

  it('evaluates response assertions for status, duration, bodyContains, and jsonPathExists', () => {
    const res: HttpResponse = {
      ok: true,
      status: 201,
      statusText: 'Created',
      headers: {},
      body: '{"data":{"id":42,"name":"DevForge"}}',
      contentType: 'application/json',
      isJson: true,
      durationMs: 120,
      sizeBytes: 36,
      timestamp: 1700000000000,
    }
    const results = evaluateAssertions(
      [
        { id: '1', enabled: true, target: 'status', expected: '201' },
        { id: '2', enabled: true, target: 'durationMs', expected: '500' },
        { id: '3', enabled: true, target: 'bodyContains', expected: 'DevForge' },
        { id: '4', enabled: true, target: 'jsonPathExists', expected: '$.data.id' },
        { id: '5', enabled: true, target: 'jsonPathExists', expected: '$.missing' },
      ],
      res,
    )
    expect(results.map((r) => r.passed)).toEqual([true, true, true, true, false])
  })

  it('builds hierarchical folder paths and collects descendants', () => {
    const folders = [
      { id: '1', name: 'Auth', parentId: null, createdAt: '' },
      { id: '2', name: 'v1', parentId: '1', createdAt: '' },
      { id: '3', name: 'OAuth', parentId: '2', createdAt: '' },
    ]
    expect(formatFolderOptions(folders).map((o) => o.label)).toEqual(['Auth', 'Auth / v1', 'Auth / v1 / OAuth'])
    expect(collectDescendantFolderIds(folders, '1')).toEqual(['1', '2', '3'])
  })

  it('imports Postman v2.1 nested collections and resolves dynamic variables', () => {
    const postmanJson = JSON.stringify({
      info: { name: 'My API' },
      item: [
        {
          name: 'Users',
          item: [{ name: 'List Users', request: { method: 'GET', url: 'https://api.test/users' } }],
        },
      ],
    })
    const imported = parseCollectionImport(postmanJson)
    expect(imported?.folders).toHaveLength(2)
    expect(imported?.folders[1].parentId).toBe(imported?.folders[0].id)
    expect(imported?.requests[0].name).toBe('List Users')

    const interpolated = interpolateEnvString('id={{$uuid}}&ts={{$timestamp}}', [])
    expect(interpolated).not.toContain('{{$uuid}}')
    expect(interpolated).not.toContain('{{$timestamp}}')
  })
})
