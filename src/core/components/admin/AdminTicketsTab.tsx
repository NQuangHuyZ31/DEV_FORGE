import React, { useState } from 'react'
import { Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Typography, message } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { FEEDBACK_STATUS_COLOR } from '@/core/configs/feedbackConfig'
import { adminApi } from '@/core/services/admin/adminApi'
import type { FeedbackStatus, FeedbackTicket } from '@/core/types/feedback'

const { Text } = Typography

interface Props {
  tickets: FeedbackTicket[]
  loading: boolean
  statusFilter: string
  onStatusFilterChange: (val: string) => void
  onRefresh: () => void
}

export const AdminTicketsTab: React.FC<Props> = ({
  tickets,
  loading,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
}) => {
  const { t } = useTranslation()
  const [editing, setEditing] = useState<FeedbackTicket | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<{ status: FeedbackStatus; admin_reply?: string }>()

  const openReply = (ticket: FeedbackTicket) => {
    setEditing(ticket)
    form.setFieldsValue({ status: ticket.status, admin_reply: ticket.admin_reply ?? '' })
  }

  const handleSave = async (values: { status: FeedbackStatus; admin_reply?: string }) => {
    if (!editing) return
    setSaving(true)
    try {
      await adminApi.replyTicket({ id: editing.id, status: values.status, admin_reply: values.admin_reply })
      void message.success(t('admin.ticketUpdated'))
      setEditing(null)
      onRefresh()
    } catch (err) {
      void message.error(err instanceof Error ? err.message : t('admin.actionError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card
      size="small"
      title={t('admin.ticketsTitle')}
      extra={
        <Select
          size="small"
          style={{ minWidth: 160 }}
          value={statusFilter}
          onChange={onStatusFilterChange}
          options={[
            { value: '', label: t('admin.allStatuses') },
            { value: 'open', label: t('feedback.status_open') },
            { value: 'in_progress', label: t('feedback.status_in_progress') },
            { value: 'resolved', label: t('feedback.status_resolved') },
            { value: 'closed', label: t('feedback.status_closed') },
          ]}
        />
      }
    >
      <Table<FeedbackTicket>
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={tickets}
        scroll={{ x: 'max-content' }}
        pagination={{ pageSize: 15 }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 60 },
          {
            title: t('feedback.typeLabel'),
            dataIndex: 'type',
            width: 110,
            render: (tp: string) => <Tag>{t(`feedback.type_${tp}`)}</Tag>,
          },
          {
            title: t('feedback.subjectLabel'),
            dataIndex: 'subject',
            render: (sub: string, row: FeedbackTicket) => (
              <div className="flex flex-col">
                <Text strong>{sub}</Text>
                <Text type="secondary" className="text-xs">{row.message}</Text>
              </div>
            ),
          },
          { title: t('admin.colContact'), dataIndex: 'contact_email', width: 170, render: (v: string | null) => v || 'Guest' },
          { title: t('admin.colPage'), dataIndex: 'page_path', width: 140, render: (v: string | null) => v || '—' },
          {
            title: t('admin.colStatus'),
            dataIndex: 'status',
            width: 120,
            render: (st: FeedbackStatus) => <Tag color={FEEDBACK_STATUS_COLOR[st]}>{t(`feedback.status_${st}`)}</Tag>,
          },
          {
            title: t('admin.colActions'),
            key: 'actions',
            width: 100,
            render: (_: unknown, row: FeedbackTicket) => (
              <Button size="small" icon={<EditOutlined />} onClick={() => openReply(row)}>
                {t('admin.replyBtn')}
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(editing)}
        title={editing ? `#${editing.id} — ${editing.subject}` : ''}
        onCancel={() => setEditing(null)}
        footer={null}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(vals) => void handleSave(vals)}>
          <Form.Item name="status" label={t('admin.colStatus')} rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'open', label: t('feedback.status_open') },
                { value: 'in_progress', label: t('feedback.status_in_progress') },
                { value: 'resolved', label: t('feedback.status_resolved') },
                { value: 'closed', label: t('feedback.status_closed') },
              ]}
            />
          </Form.Item>
          <Form.Item name="admin_reply" label={t('feedback.adminReplyLabel')}>
            <Input.TextArea rows={4} maxLength={4000} />
          </Form.Item>
          <Space className="w-full justify-end">
            <Button onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saving}>{t('common.save')}</Button>
          </Space>
        </Form>
      </Modal>
    </Card>
  )
}
