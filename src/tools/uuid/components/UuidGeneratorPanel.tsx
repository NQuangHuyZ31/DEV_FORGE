import React from 'react'
import { Card, Col, InputNumber, List, Row, Segmented, Slider, Space, Switch, Tag, Typography } from 'antd'
import { KeyOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { IdType } from '../utils/uuid'
import { UUID_ID_OPTIONS } from '../configs/generatorOptions'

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

export const UuidGeneratorPanel: React.FC<UuidGeneratorPanelProps> = (props) => {
  const { t } = useTranslation()
  const isUuid = !['ulid', 'nanoid'].includes(props.idType)

  return (
    <>
      <Card style={{ margin: '16px 0' }} className="config-card">
        <Space orientation="vertical" style={{ width: '100%' }} size="middle">
          <div style={{ overflowX: 'auto' }}>
            <Segmented
              value={props.idType}
              onChange={(val) => props.onTypeChange(val as IdType)}
              options={UUID_ID_OPTIONS}
            />
          </div>

          <Row gutter={[24, 16]} align="middle">
            <Col xs={24} sm={12} md={8}>
              <Text strong>{t('uuid.quantityLabel')}</Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <Slider min={1} max={100} value={props.count} onChange={props.onCountChange} style={{ flex: 1 }} />
                <InputNumber min={1} max={100} value={props.count} onChange={props.onCountChange} />
              </div>
            </Col>

            {props.idType === 'nanoid' ? (
              <Col xs={24} sm={12} md={8}>
                <Text strong>{t('uuid.nanoLengthLabel')}</Text>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                  <Slider min={6} max={64} value={props.nanoLength} onChange={props.onNanoLengthChange} style={{ flex: 1 }} />
                  <InputNumber min={6} max={64} value={props.nanoLength} onChange={props.onNanoLengthChange} />
                </div>
              </Col>
            ) : (
              <>
                <Col xs={12} sm={6} md={4}>
                  <Space orientation="vertical" size="small">
                    <Text strong>{t('uuid.uppercase')}</Text>
                    <Switch checked={props.uppercase} onChange={props.onUppercaseChange} aria-label="Uppercase" />
                  </Space>
                </Col>
                {isUuid && (
                  <Col xs={12} sm={6} md={4}>
                    <Space orientation="vertical" size="small">
                      <Text strong>{t('uuid.hyphens')}</Text>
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
            <span>{t('uuid.generatedIds')}</span>
            <Tag color="blue">{t('uuid.generatedCount', { count: props.uuids.length })}</Tag>
          </Space>
        }
        extra={<CopyButton text={props.allUuidsText} label={t('uuid.copyAll')} size="small" />}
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
