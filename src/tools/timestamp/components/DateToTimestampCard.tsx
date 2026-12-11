import React from 'react'
import { Card, Space, Typography, Descriptions, DatePicker } from 'antd'
import { CalendarOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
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
}) => (
  <Card
    title={
      <Space>
        <CalendarOutlined />
        <span>Date & Time ➔ Timestamp</span>
      </Space>
    }
  >
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <div>
        <Text strong>Select Date & Time:</Text>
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
          <Descriptions.Item label="Seconds (s)">
            <Space>
              <Text code strong>
                {dateResult.seconds}
              </Text>
              <CopyButton text={String(dateResult.seconds)} size="small" type="text" />
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="Milliseconds (ms)">
            <Space>
              <Text code strong>
                {dateResult.milliseconds}
              </Text>
              <CopyButton text={String(dateResult.milliseconds)} size="small" type="text" />
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="ISO String">
            <Text code style={{ fontSize: 12 }}>
              {selectedDate?.toISOString()}
            </Text>
          </Descriptions.Item>
        </Descriptions>
      )}
    </Space>
  </Card>
)
