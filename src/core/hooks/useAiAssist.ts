import { useEffect, useRef, useState } from 'react'
import { aiApi } from '@/core/services/ai/aiApi'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { AiTaskRole } from '@/core/types/ai'

export function extractCodeBlock(raw: string): string {
  const match = raw.match(/```(?:[a-zA-Z0-9_-]+)?\s*\n([\s\S]*?)```/)
  return (match ? match[1] : raw).trim()
}

export interface UseAiAssistOptions {
  systemPrompt: string
  taskRole?: AiTaskRole
  errorFallback: string
}

export function useAiAssist({ systemPrompt, taskRole = 'general', errorFallback }: UseAiAssistOptions) {
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [meta, setMeta] = useState<{ model?: string; latencyMs?: number }>({})
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const run = async (prompt: string) => {
    const trimmed = prompt.trim()
    if (!trimmed || loading) return

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)
    setOutput('')
    setMeta({})

    try {
      await aiApi.streamComplete(
        trimmed,
        systemPrompt,
        undefined,
        {
          onDelta: (delta) => setOutput((prev) => prev + delta),
          onDone: (done) => setMeta({ model: done.model, latencyMs: done.latency_ms }),
          onError: (msg) => setError(msg),
        },
        controller.signal,
        taskRole,
      )
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(extractApiErrorMessage(err, errorFallback))
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setLoading(false)
    }
  }

  const stop = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setLoading(false)
  }

  const reset = () => {
    stop()
    setOutput('')
    setError(null)
    setMeta({})
  }

  return { loading, output, error, meta, run, stop, reset }
}
