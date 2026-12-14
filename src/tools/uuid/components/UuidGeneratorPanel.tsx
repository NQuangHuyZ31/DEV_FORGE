import React from 'react'
import { Card, Col, InputNumber, List, Row, Segmented, Slider, Space, Switch, Tag, Typography } from 'antd'
import { KeyOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { IdType } from '../utils/uuid'

const { Text } = Typography

export interface UuidGeneratorPanelProps {
  idType: IdType
  count: number
  uppercase: boolean
  hyphens: boolean
  nanoLength: number
  uuids: string[]
  allUuidsText: string
  onTypeChange: (type: IdType) => void
  onCountChange: (val: number | null) => void
  onUppercaseChange: (checked: boolean) => void
  onHyphensChange: (checked: boolean) => void
  onNanoLengthChange: (val: number | null) => void
}

const ID_OPTIONS: Array<{ label: string; value: IdType }> = [
  { label: 'UUID v4', value: 'v4' },
  { label: 'UUID v7', value: 'v7' },
  { label: 'UUID v1', value: 'v1' },
  { label: 'ULID', value: 'ulid' },
  { label: 'NanoID', value: 'nanoid' },
  { label: 'NIL', value: 'nil' },
  { label: 'MAX', value: 'max' },
]

export const UuidGeneratorPanel: React.FC<UuidGeneratorPanelProps> = (props) => {
  const isUuid = !['ulid', 'nanoid'].includes(props.idType)

  return (
    <>
      <Card style={{ margin: '16px 0' }} className="config-card">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div style={{ overflowX: 'auto' }}>
            <Segmented
              value={props.idType}
              onChange={(val) => props.onTypeChange(val as IdType)}
              options={ID_OPTIONS}
            />
          </div>

          <Row gutter={[24, 16]} align="middle">
            <Col xs={24} sm={12} md={8}>
              <Text strong>Quantity (1 - 100):</Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <Slider min={1} max={100} value={props.count} onChange={props.onCountChange} style={{ flex: 1 }} />
                <InputNumber min={1} max={100} value={props.count} onChange={props.onCountChange} />
              </div>
            </Col>

            {props.idType === 'nanoid' ? (
              <Col xs={24} sm={12} md={8}>
                <Text strong>NanoID Length (6 - 64):</Text>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                  <Slider min={6} max={64} value={props.nanoLength} onChange={props.onNanoLengthChange} style={{ flex: 1 }} />
                  <InputNumber min={6} max={64} value={props.nanoLength} onChange={props.onNanoLengthChange} />
                </div>
              </Col>
            ) : (
              <>
                <Col xs={12} sm={6} md={4}>
                  <Space direction="vertical" size="small">
                    <Text strong>Uppercase:</Text>
                    <Switch checked={props.uppercase} onChange={props.onUppercaseChange} aria-label="Uppercase" />
                  </Space>
                </Col>
                {isUuid && (
                  <Col xs={12} sm={6} md={4}>
                    <Space direction="vertical" size="small">
                      <Text strong>Hyphens:</Text>
                      <Switch checked={props.hyphens} onChange={props.onHyphensChange} aria-label="Include Hyphens" />
                    </Space>
                  </Col>
                )}
              </>
            )}
          </Row>
        </Space>
      </Card>

      <Card
        title={
          <Space>
            <KeyOutlined />
            <span>Generated IDs</span>
            <Tag color="blue">{props.uuids.length} generated</Tag>
          </Space>
        }
        extra={<CopyButton text={props.allUuidsText} label="Copy All" size="small" />}
      >
        <List
          bordered
          dataSource={props.uuids}
          renderItem={(idVal, index) => (
            <List.Item actions={[<CopyButton key="copy" text={idVal} size="small" type="text" />]} style={{ padding: '10px 16px' }}>
              <Space>
                <Tag color="default" style={{ width: 36, textAlign: 'center' }}>#{index + 1}</Tag>
                <Text code style={{ fontSize: 14 }}>{idVal}</Text>
              </Space>
            </List.Item>
          )}
        />
      </Card>
    </>
  )
}
