import React, { useEffect } from 'react'
import { Card, Button, Space, Typography, Alert, Row, Col, Input, Tag } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useBase64Text } from '../hooks/useBase64Text'
import { Base64TextConfigBar } from './Base64TextConfigBar'

const { TextArea } = Input
const { Text } = Typography

interface Base64TextTabProps {
  defaultInput?: string
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const Base64TextTab: React.FC<Base64TextTabProps> = ({
  defaultInput = 'Xin chào Việt Nam! 🇻🇳 DevForge rocks 🚀',
  onRegisterExport,
}) => {
  const state = useBase64Text(defaultInput)

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: state.output || state.input,
      filename: state.mode === 'encode' ? 'base64-encoded.txt' : 'base64-decoded.txt',
    }))
  }, [onRegisterExport, state.input, state.mode, state.output])

  return (
    <div>
      <Base64TextConfigBar
        mode={state.mode}
        variant={state.variant}
        padding={state.padding}
        lineWrap={state.lineWrap}
        onModeChange={state.handleModeChange}
        onVariantChange={state.handleVariantChange}
        onPaddingChange={state.handlePaddingChange}
        onLineWrapChange={state.handleLineWrapChange}
      />

      {state.error && (
        <Alert
          type="error"
          showIcon
          message="Processing Error"
          description={state.error}
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{state.mode === 'encode' ? 'Plain Text Input' : 'Base64 Input'}</Text>
                <Tag color={state.mode === 'encode' ? 'blue' : 'purple'}>
                  {state.input.length} chars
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
                  ? 'Enter text, Vietnamese accents, or emoji to encode...'
                  : 'Paste Base64 or Base64URL string...'
              }
              rows={14}
              className="monospace-editor"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{state.mode === 'encode' ? 'Base64 Output' : 'Decoded Text'}</Text>
                {state.output && (
                  <Tag color="cyan">
                    {state.output.length} chars
                    {state.mode === 'encode' && state.input && (
                      <span style={{ marginLeft: 4 }}>
                        (+{Math.round(((state.output.length - state.input.length) / Math.max(1, state.input.length)) * 100)}%)
                      </span>
                    )}
                  </Tag>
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
              rows={14}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
