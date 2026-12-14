import React from 'react'
import { Alert, Button, Card, Col, Descriptions, Input, Radio, Row, Space, Tag, Typography } from 'antd'
import { ClockCircleOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { TimestampConvertResult, TimestampUnit } from '../utils/timestamp'
import { DateToTimestampCard } from './DateToTimestampCard'
import type dayjs from 'dayjs'

const { Text } = Typography

export interface TimestampConverterPanelProps {
  inputTimestamp: string
  unit: TimestampUnit
  convResult: TimestampConvertResult
  selectedDate: dayjs.Dayjs | null
  dateResult: { seconds: number; milliseconds: number } | null
  onTimestampChange: (val: string) => void
  onUnitChange: (unit: TimestampUnit) => void
  onUseCurrentTime: () => void
  onDateChange: (val: dayjs.Dayjs | null) => void
}

export const TimestampConverterPanel: React.FC<TimestampConverterPanelProps> = (props) => {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card
          title={
            <Space>
              <ClockCircleOutlined />
              <span>Timestamp ➔ Human Date</span>
            </Space>
          }
          extra={
            <Button size="small" icon={<ThunderboltOutlined />} onClick={props.onUseCurrentTime}>
              Now
            </Button>
          }
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>Unix Timestamp:</Text>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <Input
                  value={props.inputTimestamp}
                  onChange={(e) => props.onTimestampChange(e.target.value)}
                  placeholder="Enter timestamp (e.g. 1776543210 or 1776543210000)"
                  className="monospace-editor"
                />
                <CopyButton text={props.inputTimestamp} />
              </div>
            </div>

            <Space align="center" wrap>
              <Text strong>Unit Mode:</Text>
              <Radio.Group
                value={props.unit}
                onChange={(e) => props.onUnitChange(e.target.value as TimestampUnit)}
                size="small"
              >
                <Radio.Button value="auto">Auto Detect</Radio.Button>
                <Radio.Button value="s">Seconds (s)</Radio.Button>
                <Radio.Button value="ms">Milliseconds (ms)</Radio.Button>
              </Radio.Group>
            </Space>

            {props.convResult.isValid ? (
              <Descriptions bordered size="small" column={1} style={{ marginTop: 8 }}>
                <Descriptions.Item label="Detected Unit">
                  <Tag color={props.convResult.unitDetected === 's' ? 'blue' : 'purple'}>
                    {props.convResult.unitDetected === 's' ? 'Seconds (10 digits)' : 'Milliseconds (13 digits)'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Local Time">
                  <Space>
                    <Text strong>{props.convResult.localString}</Text>
                    <CopyButton text={props.convResult.localString || ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="UTC (ISO 8601)">
                  <Space>
                    <Text code>{props.convResult.utcIso}</Text>
                    <CopyButton text={props.convResult.utcIso || ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="UTC String">
                  <Text>{props.convResult.utcString}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Relative Time">
                  <Tag color="cyan">{props.convResult.relative}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Seconds">
                  <Text code>{props.convResult.seconds}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Milliseconds">
                  <Text code>{props.convResult.milliseconds}</Text>
                </Descriptions.Item>
              </Descriptions>
            ) : (
              <Alert
                type="warning"
                showIcon
                message="Invalid Timestamp"
                description={props.convResult.error || 'Please enter a valid numeric Unix epoch.'}
              />
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <DateToTimestampCard
          selectedDate={props.selectedDate}
          onDateChange={props.onDateChange}
          dateResult={props.dateResult}
        />
      </Col>
    </Row>
  )
}
