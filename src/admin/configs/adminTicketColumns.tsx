import { Button, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { EditOutlined } from '@ant-design/icons'
import type { TFunction } from 'i18next'
import { FEEDBACK_STATUS_COLOR } from '@/core/configs/feedbackConfig'
import type { FeedbackStatus, FeedbackTicket } from '@/core/types/feedback'

const { Text } = Typography

export function buildAdminTicketColumns(
  t: TFunction,
  onReply: (ticket: FeedbackTicket) => void,
): ColumnsType<FeedbackTicket> {
  return [
    { title: 'ID', dataIndex: 'id', width: 55 },
    {
      title: t('feedback.typeLabel'),
      dataIndex: 'type',
      width: 100,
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
    {
      title: t('admin.colContact'),
      dataIndex: 'contact_email',
      width: 175,
      render: (v: string | null, row: FeedbackTicket) => (
        <div className="flex flex-col">
          <span>{row.submitted_by?.name || v || 'Guest'}</span>
          {v ? <Text type="secondary" className="text-xs">{v}</Text> : null}
        </div>
      ),
    },
    { title: t('admin.colPage'), dataIndex: 'page_path', width: 130, render: (v: string | null) => v || '—' },
    {
      title: t('admin.colStatus'),
      dataIndex: 'status',
      width: 115,
      render: (st: FeedbackStatus) => <Tag color={FEEDBACK_STATUS_COLOR[st]}>{t(`feedback.status_${st}`)}</Tag>,
    },
    {
      title: t('admin.colCreatedAt'),
      dataIndex: 'created_at',
      width: 155,
      render: (v: string | null) => (v ? new Date(v).toLocaleString() : '—'),
    },
    {
      title: t('admin.colHandledBy'),
      key: 'handled_by',
      width: 185,
      render: (_: unknown, row: FeedbackTicket) =>
        row.handled_by ? (
          <div className="flex flex-col">
            <Text strong className="text-xs">{row.handled_by.name}</Text>
            <Text type="secondary" className="text-[11px]">
              {row.updated_at ? new Date(row.updated_at).toLocaleString() : '—'}
            </Text>
          </div>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: t('admin.colActions'),
      key: 'actions',
      width: 95,
      render: (_: unknown, row: FeedbackTicket) => (
        <Button size="small" icon={<EditOutlined />} onClick={() => onReply(row)}>
          {t('admin.replyBtn')}
        </Button>
      ),
    },
  ]
}
