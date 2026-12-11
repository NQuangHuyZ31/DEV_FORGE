import { useState } from 'react'
import { availableIntegrations } from '@/integrations/registry'
import { useHttpExecution } from '@/core/hooks/useHttpExecution'
import type { ApiEndpoint } from '@/core/types/integration'
import type { HttpRequest } from '@/core/types/http'
import { mapEndpointToHttpRequest } from '@/integrations/jsonplaceholder/mapper'

export function useApiExplorer(onLoadIntoClient: (req: HttpRequest) => void) {
  const [activeIntegrationId, setActiveIntegrationId] = useState<string>(
    availableIntegrations[0].id
  )
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint>(
    availableIntegrations[0].endpoints[0]
  )
  const {
    loading: executing,
    response: quickResponse,
    errorInfo: quickError,
    execute,
    reset,
  } = useHttpExecution()

  const currentIntegration =
    availableIntegrations.find((item) => item.id === activeIntegrationId) ||
    availableIntegrations[0]

  const handleSelectIntegration = (key: string) => {
    setActiveIntegrationId(key)
    const target = availableIntegrations.find((i) => i.id === key)
    if (target && target.endpoints.length > 0) {
      setSelectedEndpoint(target.endpoints[0])
      reset()
    }
  }

  const handleSelectEndpoint = (endpoint: ApiEndpoint) => {
    setSelectedEndpoint(endpoint)
    reset()
  }

  const handleQuickRun = async () => {
    const req = mapEndpointToHttpRequest(currentIntegration, selectedEndpoint)
    await execute(req)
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
