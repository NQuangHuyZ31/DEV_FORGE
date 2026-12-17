import { useMemo, useState } from 'react'
import { useHttpExecution } from '@/core/hooks/useHttpExecution'
import type { ApiKeyLocation, AuthType, BodyType, FormDataItem, HttpMethod, HttpRequest, KeyValuePair } from '@/core/types/http'
import type { ApiAssertionRule, ApiEnvVar, ApiHistoryItem } from '../types/apiClient'
import { evaluateAssertions } from '../utils/assertionEvaluator'
import { parseCurlCommand } from '../utils/curlParser'
import { resolveRequestWithEnv } from '../utils/envResolver'

const DEFAULT_URL = 'https://jsonplaceholder.typicode.com/posts/1'
const DEFAULT_HEADERS: KeyValuePair[] = [{ id: '1', key: 'Accept', value: 'application/json', enabled: true }]
const DEFAULT_ASSERTIONS: ApiAssertionRule[] = [
  { id: 'tst-1', enabled: true, target: 'status', expected: '200' },
  { id: 'tst-2', enabled: true, target: 'durationMs', expected: '2000' },
]

export function useApiClient(
  initialRequest?: Partial<HttpRequest>,
  envVars: ApiEnvVar[] = [],
  onRecordHistory?: (item: ApiHistoryItem) => void,
) {
  const [prevInitialRequest, setPrevInitialRequest] = useState(initialRequest)
  const [method, setMethod] = useState<HttpMethod>(initialRequest?.method || 'GET')
  const [url, setUrl] = useState<string>(initialRequest?.url || DEFAULT_URL)
  const [params, setParams] = useState<KeyValuePair[]>(initialRequest?.params || [])
  const [headers, setHeaders] = useState<KeyValuePair[]>(initialRequest?.headers || DEFAULT_HEADERS)
  const [bodyType, setBodyType] = useState<BodyType>(initialRequest?.bodyType || 'none')
  const [bodyContent, setBodyContent] = useState<string>(initialRequest?.bodyContent || '')
  const [formData, setFormData] = useState<FormDataItem[]>(initialRequest?.formData || [])
  const [binaryFile, setBinaryFile] = useState<File | null>(initialRequest?.binaryFile ?? null)
  const [authType, setAuthType] = useState<AuthType>(initialRequest?.auth?.type || 'none')
  const [bearerToken, setBearerToken] = useState<string>(initialRequest?.auth?.token || '')
  const [apiKeyName, setApiKeyName] = useState<string>(initialRequest?.auth?.apiKeyName || 'X-API-Key')
  const [apiKeyValue, setApiKeyValue] = useState<string>(initialRequest?.auth?.apiKeyValue || '')
  const [apiKeyLocation, setApiKeyLocation] = useState<ApiKeyLocation>(initialRequest?.auth?.apiKeyLocation || 'header')
  const [activeSavedMeta, setActiveSavedMeta] = useState<{ id?: string; name?: string; folderId?: string }>({})

  const { loading, response, errorInfo, execute, cancel } = useHttpExecution()
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [useProxy, setUseProxy] = useState<boolean>(false)
  const [assertions, setAssertions] = useState<ApiAssertionRule[]>(DEFAULT_ASSERTIONS)
  const assertionResults = useMemo(() => evaluateAssertions(assertions, response), [assertions, response])

  const loadHttpRequest = (req: Partial<HttpRequest>, meta?: { id?: string; name?: string; folderId?: string }) => {
    if (req.method) setMethod(req.method)
    if (req.url !== undefined) setUrl(req.url)
    if (req.params) setParams(req.params)
    if (req.headers) setHeaders(req.headers)
    if (req.bodyType) setBodyType(req.bodyType)
    if (req.bodyContent !== undefined) setBodyContent(req.bodyContent)
    if (req.formData) setFormData(req.formData)
    if (req.binaryFile !== undefined) setBinaryFile(req.binaryFile)
    if (req.auth) {
      setAuthType(req.auth.type)
      setBearerToken(req.auth.token || '')
      setApiKeyName(req.auth.apiKeyName || 'X-API-Key')
      setApiKeyValue(req.auth.apiKeyValue || '')
      setApiKeyLocation(req.auth.apiKeyLocation || 'header')
    }
    if (meta) setActiveSavedMeta(meta)
  }

  if (initialRequest !== prevInitialRequest) {
    setPrevInitialRequest(initialRequest)
    if (initialRequest) loadHttpRequest(initialRequest)
  }

  const buildRequest = (shouldProxy = useProxy): HttpRequest => ({
    url,
    method,
    params,
    headers,
    bodyType,
    bodyContent,
    formData,
    binaryFile,
    auth: { type: authType, token: bearerToken, apiKeyName, apiKeyValue, apiKeyLocation },
    timeoutMs: 30000,
    useProxy: shouldProxy,
  })

  const handleSend = async (overrideProxy?: boolean) => {
    if (loading) return
    const rawReq = buildRequest(overrideProxy !== undefined ? overrideProxy : useProxy)
    const resolvedReq = resolveRequestWithEnv(rawReq, envVars)
    const startedAt = Date.now()
    const res = await execute(resolvedReq)
    onRecordHistory?.({
      id: `hist-${Date.now()}`,
      method: rawReq.method,
      url: resolvedReq.url,
      status: res.success ? res.response?.status : res.error?.status,
      durationMs: res.success ? res.response?.durationMs : Date.now() - startedAt,
      timestamp: new Date().toISOString(),
      request: rawReq,
    })
  }

  const importCurl = (curlCommand: string) => {
    const parsed = parseCurlCommand(curlCommand)
    loadHttpRequest(parsed, {})
  }

  return {
    method, setMethod, url, setUrl, params, setParams, headers, setHeaders,
    bodyType, setBodyType, bodyContent, setBodyContent,
    formData, setFormData, binaryFile, setBinaryFile,
    authType, setAuthType, bearerToken, setBearerToken,
    apiKeyName, setApiKeyName, apiKeyValue, setApiKeyValue,
    apiKeyLocation, setApiKeyLocation,
    activeSavedMeta, setActiveSavedMeta,
    loading, response, errorInfo, corsModalOpen, setCorsModalOpen,
    useProxy, setUseProxy,
    assertions, setAssertions, assertionResults,
    currentRequest: buildRequest(),
    loadHttpRequest,
    importCurl,
    handleSend,
    handleRetryWithProxy: () => { setUseProxy(true); void handleSend(true) },
    handleCancel: cancel,
  }
}
