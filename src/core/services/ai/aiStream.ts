import { API_BASE_URL, AUTH_TOKEN_STORAGE_KEY } from '@/core/services/http/apiClient'
import { getStorageItem } from '@/core/utils/storage'
import type { AiCompletionResult, AiTaskRole } from '@/core/types/ai'

export interface AiStreamHandlers {
  onDelta: (chunk: string) => void
  onDone: (meta: Omit<AiCompletionResult, 'content'>) => void
  onError: (message: string) => void
}

const AI_STREAM_TIMEOUT_MS = 90_000

function dispatchSseBlock(block: string, handlers: AiStreamHandlers, state: { finished: boolean }): void {
  let eventName = 'message'
  const dataLines: string[] = []
  for (const rawLine of block.split('\n')) {
    const line = rawLine.trimEnd()
    if (line.startsWith('event:')) eventName = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
  }
  const rawData = dataLines.join('\n')
  if (!rawData) return

  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(rawData) as Record<string, unknown>
  } catch {
    return
  }

  if (eventName === 'delta' && typeof parsed.text === 'string') {
    handlers.onDelta(parsed.text)
  } else if (eventName === 'done') {
    state.finished = true
    handlers.onDone({
      model: String(parsed.model ?? ''),
      provider: String(parsed.provider ?? ''),
      latency_ms: Number(parsed.latency_ms ?? 0),
      fallback_used: Boolean(parsed.fallback_used ?? false),
    })
  } else if (eventName === 'error') {
    state.finished = true
    handlers.onError(String(parsed.message ?? 'AI streaming failed.'))
  }
}

export async function postAiStream(
  payload: { prompt: string; system_prompt?: string; connection_id?: number; task_role?: AiTaskRole },
  handlers: AiStreamHandlers,
  externalSignal?: AbortSignal,
): Promise<void> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(new Error('AI stream timeout')), AI_STREAM_TIMEOUT_MS)
  const onAbort = () => controller.abort(externalSignal?.reason)
  externalSignal?.addEventListener('abort', onAbort, { once: true })

  try {
    const token = getStorageItem(AUTH_TOKEN_STORAGE_KEY)
    const resp = await fetch(`${API_BASE_URL}/ai/ai/stream`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    })

    if (!resp.ok || !resp.body) {
      let msg = `HTTP ${resp.status}`
      try {
        const errJson = (await resp.json()) as { message?: string }
        if (errJson?.message) msg = errJson.message
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(msg)
    }

    const reader = resp.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    const state = { finished: false }

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')

      let sepIndex = buffer.indexOf('\n\n')
      while (sepIndex !== -1) {
        const block = buffer.slice(0, sepIndex)
        buffer = buffer.slice(sepIndex + 2)
        if (block.trim()) dispatchSseBlock(block, handlers, state)
        sepIndex = buffer.indexOf('\n\n')
      }
    }

    if (buffer.trim()) dispatchSseBlock(buffer, handlers, state)
    if (!state.finished) {
      handlers.onDone({ model: '', provider: '', latency_ms: 0 })
    }
  } finally {
    window.clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onAbort)
  }
}
