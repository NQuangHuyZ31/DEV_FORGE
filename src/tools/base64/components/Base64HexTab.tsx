import React, { useEffect } from 'react'
import { Card, Button, Space, Typography, Alert, Radio, Row, Col, Input, Tag } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useBase64Hex, type HexDirectionMode } from '../hooks/useBase64Hex'

const { TextArea } = Input
const { Text } = Typography

interface Base64HexTabProps {
  defaultHex?: string
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const Base64HexTab: React.FC<Base64HexTabProps> = ({
  defaultHex = '48656c6c6f20446576466f726765',
  onRegisterExport,
}) => {
  const state = useBase64Hex(defaultHex)

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: state.output || state.input,
      filename: state.mode === 'encode' ? 'hex-to-base64.txt' : 'base64-to-hex.txt',
    }))
  }, [onRegisterExport, state.input, state.mode, state.output])

  return (
    <div>
      <Card style={{ marginBottom: 16 }} size="small" className="config-card">
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={12}>
            <Space size="middle" align="center">
              <Text strong>Conversion Direction:</Text>
              <Radio.Group
                value={state.mode}
                onChange={(e) => state.handleModeChange(e.target.value as HexDirectionMode)}
                buttonStyle="solid"
              >
                <Radio.Button value="encode">Hex ➔ Base64</Radio.Button>
                <Radio.Button value="decode">Base64 ➔ Hex</Radio.Button>
              </Radio.Group>
            </Space>
          </Col>

          <Col xs={24} sm={12}>
            {state.mode === 'decode' && (
              <Space align="center">
                <Text strong>Hex Format:</Text>
                <Radio.Group
                  value={state.spaceDelimited}
                  size="small"
                  onChange={(e) => state.handleSpaceDelimitedChange(e.target.value)}
                >
                  <Radio.Button value={true}>Space-separated (48 65 6c)</Radio.Button>
                  <Radio.Button value={false}>Continuous (48656c)</Radio.Button>
                </Radio.Group>
              </Space>
            )}
          </Col>
        </Row>
      </Card>

      {state.error && (
        <Alert
          type="error"
          showIcon
          message="Hex Conversion Error"
          description={state.error}
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{state.mode === 'encode' ? 'Hex Input' : 'Base64 Input'}</Text>
                <Tag color={state.mode === 'encode' ? 'orange' : 'purple'}>
                  {state.input.replace(/\s/g, '').length} chars
                </Tag>
              </Space>
            }
            extra={
              <Button size="small" icon={<SwapOutlined />} onClick={state.handleSwap}>
                Swap
              </Button>
            }
            className="editor-card"
          >
            <TextArea
              value={state.input}
              onChange={(e) => state.handleInputChange(e.target.value)}
              placeholder={
                state.mode === 'encode'
                  ? 'Enter Hex string (e.g. 48 65 6c 6c 6f or 48656c6c6f)...'
                  : 'Paste Base64 string to convert to Hex...'
              }
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{state.mode === 'encode' ? 'Base64 Output' : 'Hex Output'}</Text>
                {state.output && (
                  <Tag color="cyan">{state.output.replace(/\s/g, '').length} chars</Tag>
                )}
              </Space>
            }
            extra={<CopyButton text={state.output} size="small" />}
            className="editor-card"
          >
            <TextArea
              value={state.output}
              readOnly
              placeholder="Result will appear automatically here..."
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
