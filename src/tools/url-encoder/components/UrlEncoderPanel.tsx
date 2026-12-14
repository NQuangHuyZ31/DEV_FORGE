import React from 'react'
import { Alert, Card, Col, Input, Radio, Row, Space, Switch, Typography } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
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
  return (
    <>
      <div className="my-4">
        <Space size="middle" wrap>
          <Radio.Group value={props.action} onChange={(e) => props.onActionChange(e.target.value as UrlActionType)} buttonStyle="solid">
            <Radio.Button value="encode">Encode URL</Radio.Button>
            <Radio.Button value="decode">Decode URL</Radio.Button>
          </Radio.Group>

          <Radio.Group value={props.mode} onChange={(e) => props.onModeChange(e.target.value as UrlEncodeMode)}>
            <Radio.Button value="component">Component (encodeURIComponent)</Radio.Button>
            <Radio.Button value="full">Full URL (encodeURI)</Radio.Button>
          </Radio.Group>

          <Space size="small">
            <Switch
              size="small"
              checked={props.spaceAsPlus}
              disabled={props.mode !== 'component'}
              onChange={props.onSpaceAsPlusChange}
              aria-label="Space as +"
            />
            <Text>Form Space (+)</Text>
          </Space>

          <Space size="small">
            <Switch size="small" checked={props.batchMode} onChange={props.onBatchModeChange} aria-label="Batch Line Mode" />
            <Text>Batch Lines</Text>
          </Space>
        </Space>
      </div>

      {props.error && (
        <Alert type="error" showIcon message="URL Processing Error" description={props.error} className="mb-4" />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><LinkOutlined /><Text strong>{props.action === 'encode' ? 'Raw URL / Text' : 'Encoded String'}</Text></Space>}
            className="editor-card"
          >
            <TextArea
              value={props.input}
              onChange={(e) => props.onInputChange(e.target.value)}
              placeholder={props.action === 'encode' ? 'Paste raw URL or query text...' : 'Paste percent-encoded URL...'}
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{props.action === 'encode' ? 'Encoded Output' : 'Decoded Output'}</Text>
                {props.output && <Text type="secondary" style={{ fontSize: 12 }}>({props.output.length} chars)</Text>}
              </Space>
            }
            extra={<CopyButton text={props.output} size="small" />}
            className="editor-card"
          >
            <TextArea value={props.output} readOnly placeholder="Output will appear automatically here..." rows={12} className="monospace-editor" />
          </Card>
        </Col>
      </Row>
    </>
  )
}
