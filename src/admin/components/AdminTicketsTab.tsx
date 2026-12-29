import React, { useMemo, useState } from 'react'
import { Button, Card, Form, Input, Modal, Select, Space, Table, message } from 'antd'
import { useTranslation } from 'react-i18next'
import type { FeedbackStatus, FeedbackTicket } from '@/core/types/feedback'
import { buildAdminTicketColumns } from '../configs/adminTicketColumns'
import { adminApi } from '../services/adminApi'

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

  const columns = useMemo(
    () =>
      buildAdminTicketColumns(t, (ticket) => {
        setEditing(ticket)
        form.setFieldsValue({ status: ticket.status, admin_reply: ticket.admin_reply ?? '' })
      }),
    [t, form],
  )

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
        columns={columns}
        scroll={{ x: 'max-content' }}
        pagination={{ pageSize: 15 }}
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
