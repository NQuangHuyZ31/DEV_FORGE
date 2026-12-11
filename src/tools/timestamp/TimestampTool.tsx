import React from 'react'
import { Card, Button, Space, Typography, Input, Radio, Row, Col, Descriptions, Tag, Alert } from 'antd'
import { ClockCircleOutlined, ThunderboltOutlined, GlobalOutlined } from '@ant-design/icons'
import type { TimestampUnit } from '@/tools/timestamp/utils/timestamp'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useTimestampConverter } from './hooks/useTimestampConverter'
import { DateToTimestampCard } from './components/DateToTimestampCard'

const { Text } = Typography

export const TimestampTool: React.FC = () => {
  const ts = useTimestampConverter()

  return (
    <div className="tool-container">
      <ToolHeader
        title="Unix Timestamp Converter"
        description="Convert epoch timestamps between Seconds, Milliseconds, ISO 8601 UTC, and Local timezone."
        extra={
          <Card
            size="small"
            style={{ background: 'var(--card-bg-subtle)' }}
          >
            <Space wrap>
              <ClockCircleOutlined style={{ color: '#1677ff' }} />
              <Text>Current Epoch:</Text>
              <Text strong code style={{ fontSize: 15 }}>
                {ts.currentEpoch}
              </Text>
              <CopyButton text={String(ts.currentEpoch)} size="small" />
            </Space>
          </Card>
        }
      />

      <div style={{ margin: '16px 0' }}>
        <Space wrap>
          <Tag color="geekblue" icon={<GlobalOutlined />}>
            Local Timezone: {ts.tzInfo.timezone} ({ts.tzInfo.offsetString})
          </Tag>
        </Space>
      </div>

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
              <Button size="small" icon={<ThunderboltOutlined />} onClick={ts.handleUseCurrentTime}>
                Now
              </Button>
            }
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div>
                <Text strong>Unix Timestamp:</Text>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <Input
                    value={ts.inputTimestamp}
                    onChange={(e) => ts.setInputTimestamp(e.target.value)}
                    placeholder="Enter timestamp (e.g. 1776543210 or 1776543210000)"
                    className="monospace-editor"
                  />
                  <CopyButton text={ts.inputTimestamp} />
                </div>
              </div>

              <div>
                <Space align="center" wrap>
                  <Text strong>Unit Mode:</Text>
                  <Radio.Group
                    value={ts.unit}
                    onChange={(e) => ts.setUnit(e.target.value as TimestampUnit)}
                    size="small"
                  >
                    <Radio.Button value="auto">Auto Detect</Radio.Button>
                    <Radio.Button value="s">Seconds (s)</Radio.Button>
                    <Radio.Button value="ms">Milliseconds (ms)</Radio.Button>
                  </Radio.Group>
                </Space>
              </div>

              {ts.convResult.isValid ? (
                <Descriptions bordered size="small" column={1} style={{ marginTop: 8 }}>
                  <Descriptions.Item label="Detected Unit">
                    <Tag color={ts.convResult.unitDetected === 's' ? 'blue' : 'purple'}>
                      {ts.convResult.unitDetected === 's' ? 'Seconds (10 digits)' : 'Milliseconds (13 digits)'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Local Time">
                    <Space>
                      <Text strong>{ts.convResult.localString}</Text>
                      <CopyButton text={ts.convResult.localString || ''} size="small" type="text" />
                    </Space>
                  </Descriptions.Item>
                  <Descriptions.Item label="UTC (ISO 8601)">
                    <Space>
                      <Text code>{ts.convResult.utcIso}</Text>
                      <CopyButton text={ts.convResult.utcIso || ''} size="small" type="text" />
                    </Space>
                  </Descriptions.Item>
                  <Descriptions.Item label="UTC String">
                    <Text>{ts.convResult.utcString}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Relative Time">
                    <Tag color="cyan">{ts.convResult.relative}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Seconds">
                    <Text code>{ts.convResult.seconds}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Milliseconds">
                    <Text code>{ts.convResult.milliseconds}</Text>
                  </Descriptions.Item>
                </Descriptions>
              ) : (
                <Alert
                  type="warning"
                  showIcon
                  message="Invalid Timestamp"
                  description={ts.convResult.error || 'Please enter a valid numeric Unix epoch.'}
                />
              )}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <DateToTimestampCard
            selectedDate={ts.selectedDate}
            onDateChange={ts.setSelectedDate}
            dateResult={ts.dateResult}
          />
        </Col>
      </Row>
    </div>
  )
}
