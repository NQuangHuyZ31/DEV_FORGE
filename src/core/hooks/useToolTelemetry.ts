import { useEffect, useRef } from 'react'
import { telemetryApi } from '@/core/services/telemetry/telemetryApi'

export function useToolTelemetry(toolId: string | undefined, pathname: string, authenticated: boolean): void {
  const lastTrackedRef = useRef<string>('')

  useEffect(() => {
    if (!toolId) return
    const key = `${toolId}:${pathname}`
    if (lastTrackedRef.current === key) return
    lastTrackedRef.current = key
    telemetryApi.trackEvent(
      { event_name: 'tool.opened', tool_id: toolId, path: pathname, target: toolId },
      authenticated,
    )
  }, [toolId, pathname, authenticated])
}
