import React from 'react'
import { Alert, Card, Col, Input, Radio, Row, Space, Switch, Typography } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { UrlActionType } from '../hooks/useUrlEncoder'
import type { UrlEncodeMode } from '../utils/url'

const { TextArea } = Input
const { Text } = Typography

export interface UrlEncoderPanelProps {
  action: UrlActionType
  mode: UrlEncodeMode
  spaceAsPlus: boolean
  batchMode: boolean
  input: string
  output: string
  error: string | null
  onActionChange: (action: UrlActionType) => void
  onModeChange: (mode: UrlEncodeMode) => void
  onSpaceAsPlusChange: (checked: boolean) => void
  onBatchModeChange: (checked: boolean) => void
  onInputChange: (val: string) => void
}

export const UrlEncoderPanel: React.FC<UrlEncoderPanelProps> = (props) => {
  const { t } = useTranslation()
  return (
    <>
      <div className="my-4">
        <Space size="middle" wrap>
          <Radio.Group value={props.action} onChange={(e) => props.onActionChange(e.target.value as UrlActionType)} buttonStyle="solid">
            <Radio.Button value="encode">{t('urlEncoder.encodeUrl')}</Radio.Button>
            <Radio.Button value="decode">{t('urlEncoder.decodeUrl')}</Radio.Button>
          </Radio.Group>

          <Radio.Group value={props.mode} onChange={(e) => props.onModeChange(e.target.value as UrlEncodeMode)}>
            <Radio.Button value="component">{t('urlEncoder.componentMode')}</Radio.Button>
            <Radio.Button value="full">{t('urlEncoder.fullMode')}</Radio.Button>
          </Radio.Group>

          <Space size="small">
            <Switch
              size="small"
              checked={props.spaceAsPlus}
              disabled={props.mode !== 'component'}
              onChange={props.onSpaceAsPlusChange}
              aria-label="Space as +"
            />
            <Text>{t('urlEncoder.formSpace')}</Text>
          </Space>

          <Space size="small">
            <Switch size="small" checked={props.batchMode} onChange={props.onBatchModeChange} aria-label="Batch Line Mode" />
            <Text>{t('urlEncoder.batchLines')}</Text>
          </Space>
        </Space>
      </div>

      {props.error && (
        <Alert type="error" showIcon message={t('urlEncoder.errorTitle')} description={props.error} className="mb-4" />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><LinkOutlined /><Text strong>{props.action === 'encode' ? t('urlEncoder.rawUrlText') : t('urlEncoder.encodedString')}</Text></Space>}
            className="editor-card"
          >
            <TextArea
              value={props.input}
              onChange={(e) => props.onInputChange(e.target.value)}
              placeholder={props.action === 'encode' ? t('urlEncoder.rawPlaceholder') : t('urlEncoder.encodedPlaceholder')}
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{props.action === 'encode' ? t('urlEncoder.encodedOutput') : t('urlEncoder.decodedOutput')}</Text>
                {props.output && <Text type="secondary" style={{ fontSize: 12 }}>{t('urlEncoder.charsSuffix', { count: props.output.length })}</Text>}
              </Space>
            }
            extra={<CopyButton text={props.output} size="small" />}
            className="editor-card"
          >
            <TextArea value={props.output} readOnly placeholder={t('urlEncoder.outputPlaceholder')} rows={12} className="monospace-editor" />
          </Card>
        </Col>
      </Row>
    </>
  )
}
