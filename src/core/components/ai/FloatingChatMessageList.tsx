import React, { useEffect, useRef } from 'react'
import { Spin, Tag, Typography, theme } from 'antd'
import { RobotOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { renderSafeMarkdown, type ChatMessage } from './chatSession'

const { Text } = Typography

interface FloatingChatMessageListProps {
  messages: ChatMessage[]
  sending: boolean
  isOpen: boolean
  activeToolName?: string
}

export const FloatingChatMessageList: React.FC<FloatingChatMessageListProps> = ({
  messages,
  sending,
  isOpen,
  activeToolName,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const listEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages.length, sending])

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {messages.length === 0 ? (
        <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 300, padding: '20px 12px' }}>
          <RobotOutlined style={{ fontSize: 28, color: token.colorPrimary, marginBottom: 8 }} />
          <div>
            <Text strong>{t('aiChat.emptyTitle')}</Text>
          </div>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
            {activeToolName ? t('aiChat.emptyToolHint', { tool: activeToolName }) : t('aiChat.emptyHint')}
          </Text>
        </div>
      ) : (
        messages
          .filter((msg) => msg.role === 'user' || msg.isError || msg.content !== '')
          .map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <div
              key={msg.id}
              style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', gap: 4 }}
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
  )
}
