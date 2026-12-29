import { authHttp } from '@/core/services/auth/authApi'
import { apiClient } from '@/core/services/http/apiClient'

export interface TelemetryEventPayload {
  event_name: string
  tool_id?: string
  path?: string
  target?: string
  properties?: Record<string, unknown>
}

const MAX_BUFFER_SIZE = 10
const FLUSH_INTERVAL_MS = 5000

let buffer: TelemetryEventPayload[] = []
let lastAuth = false
let flushTimer: ReturnType<typeof setTimeout> | null = null
let lifecycleBound = false

function bindLifecycleFlush(): void {
  if (lifecycleBound || typeof document === 'undefined') return
  lifecycleBound = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void telemetryApi.flush()
    }
  })
}

export const telemetryApi = {
  trackEvent(event: TelemetryEventPayload, authenticated: boolean): void {
    bindLifecycleFlush()
    lastAuth = authenticated
    buffer.push(event)

    if (buffer.length >= MAX_BUFFER_SIZE) {
      void this.flush()
      return
    }
    if (!flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null
        void this.flush()
      }, FLUSH_INTERVAL_MS)
    }
  },

  async flush(): Promise<void> {
    if (flushTimer) {
      clearTimeout(flushTimer)
      flushTimer = null
    }
    if (buffer.length === 0) return

    const batch = buffer
    buffer = []
    const client = lastAuth ? authHttp : apiClient
    await client.post('/core/telemetry/batch', { events: batch }).catch(() => { /* ignore */ })
  },

  async trackToolUsage(toolId: string, path: string, authenticated: boolean): Promise<void> {
    this.trackEvent({ event_name: 'tool.opened', tool_id: toolId, path, target: toolId }, authenticated)
  },
}
