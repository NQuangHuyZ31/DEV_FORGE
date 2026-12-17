import axios, { type AxiosRequestConfig, type AxiosResponse, isAxiosError } from 'axios'
import { authHttp } from '@/core/services/auth/authApi'
import type { HttpRequest, HttpResponse, HttpErrorInfo } from '@/core/types/http'
import { buildRequest } from './request-builder'
import { parseAxiosResponse } from './response-parser'
import { mapHttpError } from './error-mapper'

export interface ExecuteResult {
  success: boolean
  response?: HttpResponse
  error?: HttpErrorInfo
}

export class HttpClient {
  private activeAbortController: AbortController | null = null

  /**
   * Cancel ongoing request if any
   */
  public cancel(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort()
      this.activeAbortController = null
    }
  }

  /**
   * Check if request is currently pending
   */
  public isPending(): boolean {
    return this.activeAbortController !== null
  }

  /**
   * Execute an HTTP request via Axios with optional CORS Proxy
   */
  public async execute(req: HttpRequest): Promise<ExecuteResult> {
    // 1. Build and validate request before dispatch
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

    // Abort previous in-flight request if present
    this.cancel()

    const controller = new AbortController()
    this.activeAbortController = controller
    const timeoutMs = req.timeoutMs || 30000

    const startTime = performance.now()

    // 2. Handle Proxy Mode (Bypass CORS)
    if (req.useProxy) {
      const isBinaryOrForm =
        (typeof FormData !== 'undefined' && built.body instanceof FormData) ||
        (typeof File !== 'undefined' && built.body instanceof File)
      if (isBinaryOrForm) {
        this.activeAbortController = null
        return {
          success: false,
          error: {
            group: 'cors',
            title: 'File Upload Not Supported via Proxy',
            message: 'Disable CORS Proxy when sending form-data or binary files.',
            hint: 'Turn off the CORS Proxy toggle to upload directly from the browser.',
          },
        }
      }
      const isProd = import.meta.env.PROD
      const proxyPayload = {
        url: built.fullUrl,
        method: req.method,
        headers: built.headers,
        data: built.body,
        timeoutMs,
      }
      const proxyConfig: AxiosRequestConfig = {
        signal: controller.signal,
        timeout: timeoutMs + 2000,
        validateStatus: () => true,
      }

      try {
        const proxyRes = isProd
          ? await authHttp.post('/api-client/proxy/forward', proxyPayload, proxyConfig)
          : await axios.post('/api/proxy', proxyPayload, proxyConfig)

        if (isProd && proxyRes.status === 401) {
          this.activeAbortController = null
          return {
            success: false,
            error: {
              group: 'cors',
              title: 'Sign In Required for Cloud Proxy',
              message: 'Please sign in to your DevForge account to use the Backend CORS Proxy.',
              hint: 'Sign in via the top bar or disable CORS Proxy if the target API supports browser CORS.',
            },
          }
        }

        if (proxyRes.data && !proxyRes.data.proxyError && typeof proxyRes.data.status === 'number') {
          const durationMs = proxyRes.data.durationMs || Math.round(performance.now() - startTime)
          this.activeAbortController = null

          const response = parseAxiosResponse(
            {
              status: proxyRes.data.status,
              statusText: proxyRes.data.statusText || 'OK',
              headers: proxyRes.data.headers,
              data: proxyRes.data.data,
            },
            durationMs
          )

          response.isProxied = true

          if (!response.ok) {
            return {
              success: false,
              response,
              error: mapHttpError(null, durationMs, response),
            }
          }

          return {
            success: true,
            response,
          }
        }

        this.activeAbortController = null
        return {
          success: false,
          error: {
            group: 'cors',
            title: isProd ? 'Backend Proxy Error' : 'Local Proxy Error',
            message: proxyRes.data?.message || 'The CORS proxy failed to forward the request.',
            hint: 'Ensure the target server is a public URL and reachable.',
          },
        }
      } catch (proxyErr: unknown) {
        this.activeAbortController = null
        return {
          success: false,
          error: controller.signal.aborted
            ? mapHttpError(proxyErr, Math.round(performance.now() - startTime))
            : {
                group: 'cors',
                title: isProd ? 'Backend Proxy Unavailable' : 'Local Proxy Unavailable',
                message: isProd
                  ? 'Backend CORS proxy (/api/api-client/proxy/forward) is unreachable.'
                  : 'Local CORS proxy (/api/proxy) is not available in this environment.',
                hint: isProd
                  ? 'Verify your backend API connection or configure CORS headers on the target API.'
                  : 'Run DevForge locally with Vite dev server or configure CORS headers on the target API.',
              },
        }
      }
    }

    // 3. Direct Browser Dispatch via Axios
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
        return {
          success: false,
          response,
          error: mapHttpError(null, durationMs, response),
        }
      }

      return {
        success: true,
        response,
      }
    } catch (err: unknown) {
      this.activeAbortController = null
      const durationMs = Math.round(performance.now() - startTime)

      if (isAxiosError(err) && err.response) {
        const response = parseAxiosResponse(err.response, durationMs)
        return {
          success: false,
          response,
          error: mapHttpError(err, durationMs, response),
        }
      }

      return {
        success: false,
        error: mapHttpError(err, durationMs),
      }
    }
  }
}

export const defaultHttpClient = new HttpClient()
