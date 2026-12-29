import React from 'react'
import { Alert, Empty, Space, Spin, Tag, Typography, theme } from 'antd'
import { useTranslation } from 'react-i18next'
import { FEEDBACK_STATUS_COLOR } from '@/core/configs/feedbackConfig'
import type { FeedbackTicket } from '@/core/types/feedback'

const { Text, Paragraph } = Typography

interface FeedbackHistoryListProps {
  tickets: FeedbackTicket[]
  loading: boolean
}

export const FeedbackHistoryList: React.FC<FeedbackHistoryListProps> = ({ tickets, loading }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()

  return (
    <Spin spinning={loading}>
      {tickets.length === 0 ? (
        <Empty description={t('feedback.emptyHistory')} />
      ) : (
        <Space orientation="vertical" size={10} className="w-full max-h-[380px] overflow-y-auto">
          {tickets.map((tk) => (
            <div
              key={tk.id}
              className="p-3 rounded-lg"
              style={{ border: `1px solid ${token.colorBorderSecondary}` }}
            >
              <div className="flex justify-between items-start gap-2 mb-1">
                <Text strong>{tk.subject}</Text>
                <Space size={4}>
                  <Tag>{t(`feedback.type_${tk.type}`)}</Tag>
                  <Tag color={FEEDBACK_STATUS_COLOR[tk.status]}>{t(`feedback.status_${tk.status}`)}</Tag>
                </Space>
              </div>
              <Paragraph className="!mb-1 text-[13px]">{tk.message}</Paragraph>
              {tk.admin_reply ? (
                <Alert type="success" showIcon title={t('feedback.adminReplyLabel')} description={tk.admin_reply} />
              ) : null}
            </div>
          ))}
        </Space>
      )}
    </Spin>
  )
}
