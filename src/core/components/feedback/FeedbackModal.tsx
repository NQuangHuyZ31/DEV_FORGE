import React, { useCallback, useEffect, useState } from 'react'
import { Button, Form, Input, Modal, Select, Space, Tabs, Typography, message } from 'antd'
import { MessageOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { feedbackApi } from '@/core/services/feedback/feedbackApi'
import type { FeedbackTicket, FeedbackType } from '@/core/types/feedback'
import { FeedbackHistoryList } from './FeedbackHistoryList'

const { Text } = Typography

interface FeedbackModalProps {
  open: boolean
  userEmail?: string | null
  isAuthenticated: boolean
  currentPath: string
  onClose: () => void
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ open, userEmail, isAuthenticated, currentPath, onClose }) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<{ type: FeedbackType; subject: string; message: string; contact_email?: string }>()
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit')
  const [tickets, setTickets] = useState<FeedbackTicket[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) return
    setLoadingHistory(true)
    try {
      setTickets(await feedbackApi.myTickets())
    } catch {
      /* ignore */
    } finally {
      setLoadingHistory(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!open || activeTab !== 'history' || !isAuthenticated) return
    let active = true
    void Promise.resolve().then(async () => {
      if (active) await loadHistory()
    })
    return () => {
      active = false
    }
  }, [open, activeTab, isAuthenticated, loadHistory])

  const handleSubmit = async (values: { type: FeedbackType; subject: string; message: string; contact_email?: string }) => {
    setSubmitting(true)
    try {
      await feedbackApi.submit({ ...values, page_path: currentPath }, isAuthenticated)
      void message.success(t('feedback.submitSuccess'))
      form.resetFields()
      if (isAuthenticated) {
        setActiveTab('history')
        void loadHistory()
      } else {
        onClose()
      }
    } catch (err) {
      void message.error(err instanceof Error ? err.message : t('feedback.submitError'))
    } finally {
      setSubmitting(false)
    }
  }

  const submitForm = (
    <Form
      form={form}
      layout="vertical"
      initialValues={{ type: 'support' as FeedbackType, contact_email: userEmail ?? '' }}
      onFinish={(vals) => void handleSubmit(vals)}
    >
      <Form.Item name="type" label={t('feedback.typeLabel')} rules={[{ required: true }]}>
        <Select
          options={[
            { value: 'support', label: t('feedback.typeSupport') },
            { value: 'bug', label: t('feedback.typeBug') },
            { value: 'feature', label: t('feedback.typeFeature') },
            { value: 'other', label: t('feedback.typeOther') },
          ]}
        />
      </Form.Item>
      <Form.Item
        name="subject"
        label={t('feedback.subjectLabel')}
        rules={[{ required: true, message: t('feedback.subjectRequired') }, { min: 3 }]}
      >
        <Input maxLength={180} placeholder={t('feedback.subjectPlaceholder')} />
      </Form.Item>
      <Form.Item
        name="message"
        label={t('feedback.messageLabel')}
        rules={[{ required: true, message: t('feedback.messageRequired') }, { min: 5 }]}
      >
        <Input.TextArea rows={4} maxLength={4000} showCount placeholder={t('feedback.messagePlaceholder')} />
      </Form.Item>
      <Form.Item name="contact_email" label={t('feedback.emailLabel')} rules={[{ type: 'email', message: t('feedback.emailInvalid') }]}>
        <Input maxLength={180} placeholder={t('feedback.emailPlaceholder')} />
      </Form.Item>
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <Text type="secondary" className="text-xs">{t('feedback.contextPage', { path: currentPath })}</Text>
        <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={submitting}>{t('feedback.submitBtn')}</Button>
      </div>
    </Form>
  )

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      title={<Space><MessageOutlined /><span>{t('feedback.modalTitle')}</span></Space>}
    >
      {isAuthenticated ? (
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'submit' | 'history')}
          items={[
            { key: 'submit', label: t('feedback.tabSubmit'), children: submitForm },
            { key: 'history', label: t('feedback.tabHistory'), children: <FeedbackHistoryList tickets={tickets} loading={loadingHistory} /> },
          ]}
        />
      ) : (
        submitForm
      )}
    </Modal>
  )
}
