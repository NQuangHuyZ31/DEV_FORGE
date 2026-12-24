import { useEffect, useMemo, useRef, useState } from 'react'
import { AI_CONNECTIONS_UPDATED_EVENT, aiApi } from '@/core/services/ai/aiApi'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { AiConnectionItem } from '@/core/types/ai'
import {
  buildConversationPrompt,
  clearSessionMessages,
  loadSessionMessages,
  saveSessionMessages,
  type ChatMessage,
} from './chatSession'

export function useFloatingAiChat(userId: number, activeToolName: string | undefined, errorFallback: string) {
  const [connections, setConnections] = useState<AiConnectionItem[]>([])
  const [selectedConnectionId, setSelectedConnectionId] = useState<number | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSessionMessages(userId))
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    let active = true
    const syncConnections = () => {
      void aiApi
        .listConnections()
        .then((items) => {
          if (active) setConnections(items)
        })
        .catch(() => {
          // Silent on background check to avoid noisy alerts when unconfigured/offline
        })
    }
    syncConnections()
    window.addEventListener(AI_CONNECTIONS_UPDATED_EVENT, syncConnections)
    return () => {
      active = false
      window.removeEventListener(AI_CONNECTIONS_UPDATED_EVENT, syncConnections)
      abortRef.current?.abort()
    }
  }, [userId])

  const activeConnections = useMemo(() => connections.filter((c) => c.is_active), [connections])

  const effectiveConnectionId = useMemo(() => {
    if (activeConnections.length === 0) return undefined
    if (activeConnections.some((c) => c.id === selectedConnectionId)) return selectedConnectionId
    return (activeConnections.find((c) => c.is_default) ?? activeConnections[0]).id
  }, [activeConnections, selectedConnectionId])

  useEffect(() => {
    saveSessionMessages(userId, messages)
  }, [userId, messages])

  const sendMessage = async () => {
    const text = draft.trim()
    if (!text || sending) return

    const assistantId = `a-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: text },
      { id: assistantId, role: 'assistant', content: '' },
    ])
    setDraft('')
    setSending(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const prompt = buildConversationPrompt(messages, text)
      const nowStr = new Date().toLocaleString()
      const systemPrompt = activeToolName
        ? `Current local date/time: ${nowStr}. User is currently using DevForge tool "${activeToolName}". Be concise, accurate, and practical.`
        : `Current local date/time: ${nowStr}. Be concise, accurate, and practical.`

      await aiApi.streamComplete(
        prompt,
        systemPrompt,
        effectiveConnectionId,
        {
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m)),
            )
          },
          onDone: (meta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      model: meta.model || m.model,
                      provider: meta.provider || m.provider,
                      latencyMs: meta.latency_ms || m.latencyMs,
                      fallbackUsed: meta.fallback_used,
                    }
                  : m,
              ),
            )
          },
          onError: (msg) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: msg, isError: true } : m)),
            )
          },
        },
        controller.signal,
      )
    } catch (err) {
      if (controller.signal.aborted) return
      const errText = extractApiErrorMessage(err, errorFallback)
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: errText, isError: true } : m)),
      )
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setSending(false)
    }
  }

  const clearMessages = () => {
    abortRef.current?.abort()
    setMessages([])
    clearSessionMessages(userId)
  }

  return {
    activeConnections,
    effectiveConnectionId,
    setSelectedConnectionId,
    isOpen: open && activeConnections.length > 0,
    setOpen,
    messages,
    draft,
    setDraft,
    sending,
    sendMessage,
    clearMessages,
  }
}
