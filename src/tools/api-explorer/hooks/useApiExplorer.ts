import { useState } from 'react'
import { availableIntegrations } from '@/integrations/registry'
import type { ApiEndpoint } from '@/types/integration'
import type { HttpRequest, HttpResponse, HttpErrorInfo } from '@/types/http'
import { mapEndpointToHttpRequest } from '@/integrations/jsonplaceholder/mapper'
import { defaultHttpClient } from '@/services/http/http-client'

export function useApiExplorer(onLoadIntoClient: (req: HttpRequest) => void) {
  const [activeIntegrationId, setActiveIntegrationId] = useState<string>(
    availableIntegrations[0].id
  )
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint>(
    availableIntegrations[0].endpoints[0]
  )
  const [executing, setExecuting] = useState<boolean>(false)
  const [quickResponse, setQuickResponse] = useState<HttpResponse | null>(null)
  const [quickError, setQuickError] = useState<HttpErrorInfo | null>(null)

  const currentIntegration =
    availableIntegrations.find((item) => item.id === activeIntegrationId) ||
    availableIntegrations[0]

  const handleSelectIntegration = (key: string) => {
    setActiveIntegrationId(key)
    const target = availableIntegrations.find((i) => i.id === key)
    if (target && target.endpoints.length > 0) {
      setSelectedEndpoint(target.endpoints[0])
      setQuickResponse(null)
      setQuickError(null)
    }
  }

  const handleSelectEndpoint = (endpoint: ApiEndpoint) => {
    setSelectedEndpoint(endpoint)
    setQuickResponse(null)
    setQuickError(null)
  }

  const handleQuickRun = async () => {
    const req = mapEndpointToHttpRequest(currentIntegration, selectedEndpoint)
    setExecuting(true)
    setQuickResponse(null)
    setQuickError(null)

    const result = await defaultHttpClient.execute(req)
    setExecuting(false)

    if (result.success && result.response) {
      setQuickResponse(result.response)
    } else if (result.error) {
      setQuickError(result.error)
      if (result.error.rawResponse) {
        setQuickResponse(result.error.rawResponse)
      }
    }
  }

  const handleOpenInClient = () => {
    const req = mapEndpointToHttpRequest(currentIntegration, selectedEndpoint)
    onLoadIntoClient(req)
  }

  return {
    activeIntegrationId,
    currentIntegration,
    selectedEndpoint,
    executing,
    quickResponse,
    quickError,
    handleSelectIntegration,
    handleSelectEndpoint,
    handleQuickRun,
    handleOpenInClient,
  }
}
