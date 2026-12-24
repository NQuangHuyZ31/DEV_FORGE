import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, Select, Spin, Tag, Tooltip, Typography, theme } from 'antd'
import {
  CloseOutlined,
  DeleteOutlined,
  RobotOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { AI_CONNECTIONS_UPDATED_EVENT, aiApi } from '@/core/services/ai/aiApi'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { AiConnectionItem } from '@/core/types/ai'

const { Text } = Typography

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  model?: string
  provider?: string
  latencyMs?: number
  fallbackUsed?: boolean
  isError?: boolean
}

interface FloatingAiChatProps {
  userId: number
  activeToolName?: string
}

const MAX_STORED_MESSAGES = 30
const MAX_PROMPT_CHARS = 15000
const MAX_CONTEXT_TURNS = 6

function storageKeyForUser(userId: number): string {
  return `devforge:ai-chat:${userId}`
}

function loadSessionMessages(userId: number): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(storageKeyForUser(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : []
  } catch {
    return []
  }
}

function saveSessionMessages(userId: number, messages: ChatMessage[]): void {
  try {
    sessionStorage.setItem(storageKeyForUser(userId), JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)))
  } catch {
    // Ignore sessionStorage quota/security errors
  }
}

function buildConversationPrompt(history: ChatMessage[], latestUserText: string): string {
  const recent = history.filter((m) => !m.isError).slice(-MAX_CONTEXT_TURNS)
  if (recent.length === 0) {
    return latestUserText.slice(0, MAX_PROMPT_CHARS)
  }

  const lines: string[] = []
  let total = latestUserText.length + 32
  for (let i = recent.length - 1; i >= 0; i--) {
    const msg = recent[i]
    const prefix = msg.role === 'user' ? 'User' : 'Assistant'
    const entry = `${prefix}: ${msg.content}`
    if (total + entry.length + 2 > MAX_PROMPT_CHARS) break
    lines.unshift(entry)
    total += entry.length + 2
  }

  if (lines.length === 0) {
    return latestUserText.slice(0, MAX_PROMPT_CHARS)
  }

  return `${lines.join('\n\n')}\n\nUser: ${latestUserText}`
}

function renderSafeMarkdown(markdownText: string): string {
  const html = marked.parse(markdownText, { async: false }) as string
  return DOMPurify.sanitize(html)
}

export const FloatingAiChat: React.FC<FloatingAiChatProps> = ({ userId, activeToolName }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()

  const [connections, setConnections] = useState<AiConnectionItem[]>([])
  const [selectedConnectionId, setSelectedConnectionId] = useState<number | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSessionMessages(userId))
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const listEndRef = useRef<HTMLDivElement | null>(null)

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

  const activeConnections = useMemo(
    () => connections.filter((c) => c.is_active),
    [connections],
  )

  const effectiveConnectionId = useMemo(() => {
    if (activeConnections.length === 0) return undefined
    if (activeConnections.some((c) => c.id === selectedConnectionId)) return selectedConnectionId
    return (activeConnections.find((c) => c.is_default) ?? activeConnections[0]).id
  }, [activeConnections, selectedConnectionId])

  const isOpen = open && activeConnections.length > 0

  useEffect(() => {
    saveSessionMessages(userId, messages)
  }, [userId, messages])

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages.length, sending])

  if (activeConnections.length === 0) {
    return null
  }

  const handleSend = async () => {
    const text = draft.trim()
    if (!text || sending) return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setDraft('')
    setSending(true)

    try {
      const prompt = buildConversationPrompt(messages, text)
      const systemPrompt = activeToolName
        ? `User is currently using DevForge tool "${activeToolName}". Be concise, accurate, and practical.`
        : 'Be concise, accurate, and practical.'
      const res = await aiApi.complete(prompt, systemPrompt, effectiveConnectionId)
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.content,
        model: res.model,
        provider: res.provider,
        latencyMs: res.latency_ms,
        fallbackUsed: res.fallback_used,
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      const errText = extractApiErrorMessage(err, t('aiChat.errorFallback'))
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: errText,
          isError: true,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleClear = () => {
    setMessages([])
    try {
      sessionStorage.removeItem(storageKeyForUser(userId))
    } catch {
      // Ignore
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  if (!isOpen) {
    return (
      <div
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 1000,
        }}
      >
        <Tooltip title={t('aiChat.openTooltip')} placement="left">
          <Button
            type="primary"
            shape="circle"
            size="large"
            aria-label={t('aiChat.openTooltip')}
            icon={<RobotOutlined style={{ fontSize: 20 }} />}
            onClick={() => setOpen(true)}
            style={{
              width: 50,
              height: 50,
              boxShadow: token.boxShadowSecondary,
            }}
          />
        </Tooltip>
      </div>
    )
  }

  return (
    <section
      aria-label={t('aiChat.title')}
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        width: 'min(420px, calc(100vw - 24px))',
        height: 'min(580px, calc(100dvh - 88px))',
        zIndex: 1050,
        backgroundColor: token.colorBgElevated,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusLG,
        boxShadow: token.boxShadowSecondary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '10px 12px',
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          backgroundColor: token.colorBgContainer,
        }}
      >
        <RobotOutlined style={{ color: token.colorPrimary, fontSize: 18, flexShrink: 0 }} />
        <Text strong style={{ whiteSpace: 'nowrap' }}>
          {t('aiChat.title')}
        </Text>
        <Select
          size="small"
          aria-label={t('aiChat.selectModel')}
          value={effectiveConnectionId}
          onChange={(val) => setSelectedConnectionId(val)}
          style={{ flex: 1, minWidth: 0 }}
          options={activeConnections.map((c) => ({
            value: c.id,
            label: `${c.label} (${c.model})`,
          }))}
        />
        <Tooltip title={t('aiChat.clear')}>
          <Button
            size="small"
            type="text"
            aria-label={t('aiChat.clear')}
            icon={<DeleteOutlined />}
            disabled={messages.length === 0 || sending}
            onClick={handleClear}
          />
        </Tooltip>
        <Tooltip title={t('aiChat.close')}>
          <Button
            size="small"
            type="text"
            aria-label={t('aiChat.close')}
            icon={<CloseOutlined />}
            onClick={() => setOpen(false)}
          />
        </Tooltip>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              margin: 'auto',
              textAlign: 'center',
              maxWidth: 300,
              padding: '20px 12px',
            }}
          >
            <RobotOutlined style={{ fontSize: 28, color: token.colorPrimary, marginBottom: 8 }} />
            <div>
              <Text strong>{t('aiChat.emptyTitle')}</Text>
            </div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {activeToolName
                ? t('aiChat.emptyToolHint', { tool: activeToolName })
                : t('aiChat.emptyHint')}
            </Text>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user'
            return (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start',
                  gap: 4,
                }}
              >
                <div
                  style={{
                    maxWidth: '90%',
                    padding: '8px 12px',
                    borderRadius: token.borderRadius,
                    backgroundColor: isUser
                      ? token.colorPrimaryBg
                      : msg.isError
                        ? token.colorErrorBg
                        : token.colorFillQuaternary,
                    border: `1px solid ${
                      isUser
                        ? token.colorPrimaryBorder
                        : msg.isError
                          ? token.colorErrorBorder
                          : token.colorBorderSecondary
                    }`,
                    color: msg.isError ? token.colorErrorText : token.colorText,
                    fontSize: 13,
                    lineHeight: 1.5,
                    wordBreak: 'break-word',
                  }}
                >
                  {isUser ? (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <UserOutlined style={{ marginTop: 3, flexShrink: 0, opacity: 0.7 }} />
                      <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
                    </div>
                  ) : msg.isError ? (
                    <span>{msg.content}</span>
                  ) : (
                    <div
                      className="df-ai-chat-md"
                      dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(msg.content) }}
                    />
                  )}
                </div>

                {!isUser && !msg.isError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {msg.model && (
                      <Tag style={{ margin: 0, fontSize: 11 }}>
                        {msg.provider ? `${msg.provider}: ` : ''}
                        {msg.model}
                      </Tag>
                    )}
                    {msg.latencyMs !== undefined && (
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {msg.latencyMs}ms
                      </Text>
                    )}
                    {msg.fallbackUsed && (
                      <Tag color="warning" style={{ margin: 0, fontSize: 11 }}>
                        {t('aiChat.fallbackBadge')}
                      </Tag>
                    )}
                    <CopyButton text={msg.content} size="small" type="text" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {sending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 2px' }}>
            <Spin size="small" />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('aiChat.thinking')}
            </Text>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Composer */}
      <div
        style={{
          padding: '8px 10px 10px',
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          backgroundColor: token.colorBgContainer,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end' }}>
          <Input.TextArea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('aiChat.placeholder')}
            autoSize={{ minRows: 1, maxRows: 4 }}
            disabled={sending}
            style={{ flex: 1, resize: 'none' }}
          />
          <Button
            type="primary"
            aria-label={t('aiChat.send')}
            icon={<SendOutlined />}
            loading={sending}
            disabled={!draft.trim()}
            onClick={() => void handleSend()}
          />
        </div>
        <Text type="secondary" style={{ fontSize: 11, textAlign: 'center' }}>
          {t('aiChat.sessionNotice')}
        </Text>
      </div>
    </section>
  )
}
