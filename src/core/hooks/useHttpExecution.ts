import { useState, useCallback } from 'react'
import type { HttpRequest, HttpResponse, HttpErrorInfo } from '@/core/types/http'
import { defaultHttpClient } from '@/core/services/http/http-client'

/**
 * Shared hook managing HTTP request execution, cancellation, response, and error state.
 */
export function useHttpExecution() {
  const [loading, setLoading] = useState<boolean>(false)
  const [response, setResponse] = useState<HttpResponse | null>(null)
  const [errorInfo, setErrorInfo] = useState<HttpErrorInfo | null>(null)

  const execute = useCallback(async (req: HttpRequest) => {
    setErrorInfo(null)
    setResponse(null)
    setLoading(true)

    try {
      const result = await defaultHttpClient.execute(req)
      setLoading(false)

      if (result.success && result.response) {
        setResponse(result.response)
      } else if (result.error) {
        setErrorInfo(result.error)
        if (result.error.rawResponse) {
          setResponse(result.error.rawResponse)
        }
      }
      return result
    } catch (err: unknown) {
      setLoading(false)
      const fallbackError: HttpErrorInfo = {
        group: 'unknown',
        title: 'Unexpected Client Error',
        message: err instanceof Error ? err.message : String(err),
      }
      setErrorInfo(fallbackError)
      return { success: false, error: fallbackError }
    }
  }, [])

  const cancel = useCallback(() => {
    defaultHttpClient.cancel()
    setLoading(false)
  }, [])

  const reset = useCallback(() => {
    setResponse(null)
    setErrorInfo(null)
  }, [])

  return {
    loading,
    response,
    errorInfo,
    execute,
    cancel,
    reset,
  }
}
