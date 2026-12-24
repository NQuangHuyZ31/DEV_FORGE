import { useEffect, useMemo, useState } from 'react'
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

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: text }])
    setDraft('')
    setSending(true)

    try {
      const prompt = buildConversationPrompt(messages, text)
      const systemPrompt = activeToolName
        ? `User is currently using DevForge tool "${activeToolName}". Be concise, accurate, and practical.`
        : 'Be concise, accurate, and practical.'
      const res = await aiApi.complete(prompt, systemPrompt, effectiveConnectionId)
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.content,
          model: res.model,
          provider: res.provider,
          latencyMs: res.latency_ms,
          fallbackUsed: res.fallback_used,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: extractApiErrorMessage(err, errorFallback), isError: true },
      ])
    } finally {
      setSending(false)
    }
  }

  const clearMessages = () => {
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
