import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import { HttpClient } from '../http-client'
import type { HttpRequest } from '@/core/types/http'

describe('HttpClient proxy behavior', () => {
  const baseRequest: HttpRequest = {
    url: 'https://api.example.com/data',
    method: 'GET',
    params: [],
    headers: [{ id: '1', key: 'Authorization', value: 'Bearer secret', enabled: true }],
    bodyType: 'none',
    bodyContent: '',
    auth: { type: 'none' },
    useProxy: true,
  }

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('never falls back to a public third-party CORS proxy when /api/proxy fails', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Network Error'))
    const requestSpy = vi.spyOn(axios, 'request')

    const client = new HttpClient()
    const result = await client.execute(baseRequest)

    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(requestSpy).not.toHaveBeenCalled()
    expect(result.success).toBe(false)
    expect(result.error?.group).toBe('cors')
    expect(result.error?.title).toBe('Local Proxy Unavailable')
  })

  it('returns Local Proxy Error when /api/proxy responds with proxyError', async () => {
    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { proxyError: true, message: 'Connection refused' },
    })
    const requestSpy = vi.spyOn(axios, 'request')

    const client = new HttpClient()
    const result = await client.execute(baseRequest)

    expect(requestSpy).not.toHaveBeenCalled()
    expect(result.success).toBe(false)
    expect(result.error?.title).toBe('Local Proxy Error')
    expect(result.error?.message).toBe('Connection refused')
  })
})
