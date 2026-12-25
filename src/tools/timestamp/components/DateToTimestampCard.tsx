import React from 'react'
import { Card, Space, Typography, Descriptions, DatePicker } from 'antd'
import { CalendarOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'

const { Text } = Typography

interface DateToTimestampCardProps {
  selectedDate: Dayjs | null
  onDateChange: (date: Dayjs | null) => void
  dateResult: { seconds: number; milliseconds: number } | null
}

export const DateToTimestampCard: React.FC<DateToTimestampCardProps> = ({
  selectedDate,
  onDateChange,
  dateResult,
}) => {
  const { t } = useTranslation()
  return (
  <Card
    title={
      <Space>
        <CalendarOutlined />
        <span>{t('timestamp.dateToTsTitle')}</span>
      </Space>
    }
  >
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <div>
        <Text strong>{t('timestamp.selectDateTime')}</Text>
        <div style={{ marginTop: 6 }}>
          <DatePicker
            showTime
            value={selectedDate}
            onChange={onDateChange}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {dateResult && (
        <Descriptions bordered size="small" column={1} style={{ marginTop: 8 }}>
          <Descriptions.Item label={t('timestamp.secondsUnit')}>
            <Space>
              <Text code strong>
                {dateResult.seconds}
              </Text>
              <CopyButton text={String(dateResult.seconds)} size="small" type="text" />
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label={t('timestamp.msUnit')}>
            <Space>
              <Text code strong>
                {dateResult.milliseconds}
              </Text>
              <CopyButton text={String(dateResult.milliseconds)} size="small" type="text" />
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label={t('timestamp.isoString')}>
            <Text code style={{ fontSize: 12 }}>
              {selectedDate?.toISOString()}
            </Text>
          </Descriptions.Item>
        </Descriptions>
      )}
    </Space>
  </Card>
  )
}
