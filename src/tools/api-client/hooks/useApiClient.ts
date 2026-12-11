import { useState } from 'react'
import { useHttpExecution } from '@/core/hooks/useHttpExecution'
import type {
  HttpMethod,
  KeyValuePair,
  BodyType,
  AuthType,
  ApiKeyLocation,
  HttpRequest,
} from '@/core/types/http'

const DEFAULT_URL = 'https://jsonplaceholder.typicode.com/posts/1'
const DEFAULT_HEADERS: KeyValuePair[] = [
  { id: '1', key: 'Accept', value: 'application/json', enabled: true },
]

export function useApiClient(initialRequest?: Partial<HttpRequest>) {
  const [prevInitialRequest, setPrevInitialRequest] = useState(initialRequest)
  const [method, setMethod] = useState<HttpMethod>(initialRequest?.method || 'GET')
  const [url, setUrl] = useState<string>(initialRequest?.url || DEFAULT_URL)
  const [params, setParams] = useState<KeyValuePair[]>(initialRequest?.params || [])
  const [headers, setHeaders] = useState<KeyValuePair[]>(initialRequest?.headers || DEFAULT_HEADERS)
  const [bodyType, setBodyType] = useState<BodyType>(initialRequest?.bodyType || 'none')
  const [bodyContent, setBodyContent] = useState<string>(initialRequest?.bodyContent || '')

  const [authType, setAuthType] = useState<AuthType>(initialRequest?.auth?.type || 'none')
  const [bearerToken, setBearerToken] = useState<string>(initialRequest?.auth?.token || '')
  const [apiKeyName, setApiKeyName] = useState<string>(initialRequest?.auth?.apiKeyName || 'X-API-Key')
  const [apiKeyValue, setApiKeyValue] = useState<string>(initialRequest?.auth?.apiKeyValue || '')
  const [apiKeyLocation, setApiKeyLocation] = useState<ApiKeyLocation>(
    initialRequest?.auth?.apiKeyLocation || 'header'
  )

  const { loading, response, errorInfo, execute, cancel } = useHttpExecution()
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [useProxy, setUseProxy] = useState<boolean>(false)

  // Sync when initialRequest prop changes (e.g. loaded from API Explorer)
  if (initialRequest !== prevInitialRequest) {
    setPrevInitialRequest(initialRequest)
    if (initialRequest) {
      if (initialRequest.method) setMethod(initialRequest.method)
      if (initialRequest.url) setUrl(initialRequest.url)
      if (initialRequest.params) setParams(initialRequest.params)
      if (initialRequest.headers) setHeaders(initialRequest.headers)
      if (initialRequest.bodyType) setBodyType(initialRequest.bodyType)
      if (initialRequest.bodyContent !== undefined) setBodyContent(initialRequest.bodyContent)
    }
  }

  const handleSend = async (overrideProxy?: boolean) => {
    if (loading) return

    const shouldProxy = overrideProxy !== undefined ? overrideProxy : useProxy
    const req: HttpRequest = {
      url,
      method,
      params,
      headers,
      bodyType,
      bodyContent,
      auth: {
        type: authType,
        token: bearerToken,
        apiKeyName,
        apiKeyValue,
        apiKeyLocation,
      },
      timeoutMs: 30000,
      useProxy: shouldProxy,
    }

    await execute(req)
  }

  const handleRetryWithProxy = () => {
    setUseProxy(true)
    void handleSend(true)
  }

  const handleCancel = () => {
    cancel()
  }

  return {
    method,
    setMethod,
    url,
    setUrl,
    params,
    setParams,
    headers,
    setHeaders,
    bodyType,
    setBodyType,
    bodyContent,
    setBodyContent,
    authType,
    setAuthType,
    bearerToken,
    setBearerToken,
    apiKeyName,
    setApiKeyName,
    apiKeyValue,
    setApiKeyValue,
    apiKeyLocation,
    setApiKeyLocation,
    loading,
    response,
    errorInfo,
    corsModalOpen,
    setCorsModalOpen,
    useProxy,
    setUseProxy,
    handleSend,
    handleRetryWithProxy,
    handleCancel,
  }
}
