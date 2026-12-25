import React from 'react'
import { Alert, Button, Card, Col, Descriptions, Input, Radio, Row, Space, Tag, Typography } from 'antd'
import { ClockCircleOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card
          title={
            <Space>
              <ClockCircleOutlined />
              <span>{t('timestamp.tsToDateTitle')}</span>
            </Space>
          }
          extra={
            <Button size="small" icon={<ThunderboltOutlined />} onClick={props.onUseCurrentTime}>
              {t('timestamp.now')}
            </Button>
          }
        >
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('timestamp.unixTsLabel')}</Text>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <Input
                  value={props.inputTimestamp}
                  onChange={(e) => props.onTimestampChange(e.target.value)}
                  placeholder={t('timestamp.tsPlaceholder')}
                  className="monospace-editor"
                />
                <CopyButton text={props.inputTimestamp} />
              </div>
            </div>

            <Space align="center" wrap>
              <Text strong>{t('timestamp.unitModeLabel')}</Text>
              <Radio.Group
                value={props.unit}
                onChange={(e) => props.onUnitChange(e.target.value as TimestampUnit)}
                size="small"
              >
                <Radio.Button value="auto">{t('timestamp.autoDetect')}</Radio.Button>
                <Radio.Button value="s">{t('timestamp.secondsUnit')}</Radio.Button>
                <Radio.Button value="ms">{t('timestamp.msUnit')}</Radio.Button>
              </Radio.Group>
            </Space>

            {props.convResult.isValid ? (
              <Descriptions bordered size="small" column={1} style={{ marginTop: 8 }}>
                <Descriptions.Item label={t('timestamp.detectedUnit')}>
                  <Tag color={props.convResult.unitDetected === 's' ? 'blue' : 'purple'}>
                    {props.convResult.unitDetected === 's' ? t('timestamp.seconds10') : t('timestamp.ms13')}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.localTime')}>
                  <Space>
                    <Text strong>{props.convResult.localString}</Text>
                    <CopyButton text={props.convResult.localString || ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.utcIso')}>
                  <Space>
                    <Text code>{props.convResult.utcIso}</Text>
                    <CopyButton text={props.convResult.utcIso || ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.utcString')}>
                  <Text>{props.convResult.utcString}</Text>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.relativeTime')}>
                  <Tag color="cyan">{props.convResult.relative}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.seconds')}>
                  <Text code>{props.convResult.seconds}</Text>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.milliseconds')}>
                  <Text code>{props.convResult.milliseconds}</Text>
                </Descriptions.Item>
              </Descriptions>
            ) : (
              <Alert
                type="warning"
                showIcon
                title={t('timestamp.invalidTs')}
                description={props.convResult.error || t('timestamp.invalidTsDesc')}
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
