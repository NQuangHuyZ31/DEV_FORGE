import React from 'react'
import { Button, Input, Select, Tooltip, Typography, theme } from 'antd'
import { CloseOutlined, DeleteOutlined, RobotOutlined, SendOutlined } from '@ant-design/icons'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { FloatingChatMessageList } from './FloatingChatMessageList'
import { useFloatingAiChat } from './useFloatingAiChat'

const { Text } = Typography

interface FloatingAiChatProps {
  userId: number
  activeToolName?: string
}

export const FloatingAiChat: React.FC<FloatingAiChatProps> = ({ userId, activeToolName }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const chat = useFloatingAiChat(userId, activeToolName, t('aiChat.errorFallback'))

  if (chat.activeConnections.length === 0) {
    return null
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void chat.sendMessage()
    }
  }

  return (
    <AnimatePresence initial={false}>
      {!chat.isOpen ? (
        <motion.div
          key="ai-chat-trigger"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 1000 }}
        >
          <Tooltip title={t('aiChat.openTooltip')} placement="left">
            <Button
              type="primary" shape="circle" size="large"
              aria-label={t('aiChat.openTooltip')}
              icon={<RobotOutlined style={{ fontSize: 20 }} />}
              onClick={() => chat.setOpen(true)}
              style={{ width: 50, height: 50, boxShadow: token.boxShadowSecondary }}
            />
          </Tooltip>
        </motion.div>
      ) : (
        <motion.section
          key="ai-chat-panel"
          aria-label={t('aiChat.title')}
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 16 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed', right: 16, bottom: 16, transformOrigin: 'bottom right',
            width: 'min(420px, calc(100vw - 24px))', height: 'min(580px, calc(100dvh - 88px))',
            zIndex: 1050, backgroundColor: token.colorBgElevated,
            border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusLG,
            boxShadow: token.boxShadowSecondary, display: 'flex', flexDirection: 'column', overflow: 'hidden',
          }}
        >
      <div
        style={{
          padding: '10px 12px', borderBottom: `1px solid ${token.colorBorderSecondary}`,
          display: 'flex', alignItems: 'center', gap: 8, backgroundColor: token.colorBgContainer,
        }}
      >
        <RobotOutlined style={{ color: token.colorPrimary, fontSize: 18, flexShrink: 0 }} />
        <Text strong style={{ whiteSpace: 'nowrap' }}>
          {t('aiChat.title')}
        </Text>
        <Select
          size="small"
          aria-label={t('aiChat.selectModel')}
          value={chat.effectiveConnectionId}
          onChange={chat.setSelectedConnectionId}
          style={{ flex: 1, minWidth: 0 }}
          options={chat.activeConnections.map((c) => ({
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
            disabled={chat.messages.length === 0 || chat.sending}
            onClick={chat.clearMessages}
          />
        </Tooltip>
        <Tooltip title={t('aiChat.close')}>
          <Button
            size="small"
            type="text"
            aria-label={t('aiChat.close')}
            icon={<CloseOutlined />}
            onClick={() => chat.setOpen(false)}
          />
        </Tooltip>
      </div>

      <FloatingChatMessageList
        messages={chat.messages}
        sending={chat.sending}
        isOpen={chat.isOpen}
        activeToolName={activeToolName}
      />

      <div
        style={{
          padding: '8px 10px 10px', borderTop: `1px solid ${token.colorBorderSecondary}`,
          backgroundColor: token.colorBgContainer, display: 'flex', flexDirection: 'column', gap: 6,
        }}
      >
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end' }}>
          <Input.TextArea
            value={chat.draft}
            onChange={(e) => chat.setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('aiChat.placeholder')}
            autoSize={{ minRows: 1, maxRows: 4 }}
            disabled={chat.sending}
            style={{ flex: 1, resize: 'none' }}
          />
          <Button
            type="primary"
            aria-label={t('aiChat.send')}
            icon={<SendOutlined />}
            loading={chat.sending}
            disabled={!chat.draft.trim()}
            onClick={() => void chat.sendMessage()}
          />
        </div>
        <Text type="secondary" style={{ fontSize: 11, textAlign: 'center' }}>
          {t('aiChat.sessionNotice')}
        </Text>
      </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
