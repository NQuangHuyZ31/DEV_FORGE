import axios, { type AxiosRequestConfig, type AxiosResponse, isAxiosError } from 'axios'
import type { HttpRequest } from '@/core/types/http'
import { buildRequest } from './request-builder'
import { parseAxiosResponse } from './response-parser'
import { mapHttpError } from './error-mapper'
import { executeProxyRequest, type ExecuteResult } from './http-proxy'

export type { ExecuteResult }

export class HttpClient {
  private activeAbortController: AbortController | null = null

  public cancel(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort()
      this.activeAbortController = null
    }
  }

  public isPending(): boolean {
    return this.activeAbortController !== null
  }

  public async execute(req: HttpRequest): Promise<ExecuteResult> {
    const built = buildRequest(req)
    if (built.error) {
      return {
        success: false,
        error: {
          group: 'invalid-url',
          title: 'Invalid Request Configuration',
          message: built.error,
        },
      }
    }

    this.cancel()
    const controller = new AbortController()
    this.activeAbortController = controller
    const timeoutMs = req.timeoutMs || 30000
    const startTime = performance.now()

    if (req.useProxy) {
      const result = await executeProxyRequest(built, req.method, timeoutMs, controller, startTime)
      this.activeAbortController = null
      return result
    }

    try {
      const axiosConfig: AxiosRequestConfig = {
        url: built.fullUrl,
        method: req.method,
        headers: built.headers,
        data: built.body,
        signal: controller.signal,
        timeout: timeoutMs,
        validateStatus: () => true,
        responseType: 'text',
        transformResponse: [(data) => data],
      }

      const axiosResponse: AxiosResponse = await axios.request(axiosConfig)
      const durationMs = Math.round(performance.now() - startTime)
      this.activeAbortController = null

      const response = parseAxiosResponse(axiosResponse, durationMs)
      if (!response.ok) {
        return { success: false, response, error: mapHttpError(null, durationMs, response) }
      }
      return { success: true, response }
    } catch (err: unknown) {
      this.activeAbortController = null
      const durationMs = Math.round(performance.now() - startTime)

      if (isAxiosError(err) && err.response) {
        const response = parseAxiosResponse(err.response, durationMs)
        return { success: false, response, error: mapHttpError(err, durationMs, response) }
      }
      return { success: false, error: mapHttpError(err, durationMs) }
    }
  }
}

export const defaultHttpClient = new HttpClient()
