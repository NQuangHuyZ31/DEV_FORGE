import axios, { type AxiosRequestConfig } from 'axios'
import { authHttp } from '@/core/services/auth/authApi'
import type { HttpErrorInfo, HttpMethod, HttpResponse } from '@/core/types/http'
import type { BuildRequestResult } from './request-builder'
import { parseAxiosResponse } from './response-parser'
import { mapHttpError } from './error-mapper'

export interface ExecuteResult {
  success: boolean
  response?: HttpResponse
  error?: HttpErrorInfo
}

export async function executeProxyRequest(
  built: BuildRequestResult,
  method: HttpMethod,
  timeoutMs: number,
  controller: AbortController,
  startTime: number,
): Promise<ExecuteResult> {
  const isBinaryOrForm =
    (typeof FormData !== 'undefined' && built.body instanceof FormData) ||
    (typeof File !== 'undefined' && built.body instanceof File)
  if (isBinaryOrForm) {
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
    method,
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
      const response = parseAxiosResponse(
        {
          status: proxyRes.data.status,
          statusText: proxyRes.data.statusText || 'OK',
          headers: proxyRes.data.headers,
          data: proxyRes.data.data,
        },
        durationMs,
      )
      response.isProxied = true
      if (!response.ok) {
        return { success: false, response, error: mapHttpError(null, durationMs, response) }
      }
      return { success: true, response }
    }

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
