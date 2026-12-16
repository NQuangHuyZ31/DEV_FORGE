import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
              <Text strong>{t('base64.directionLabel')}</Text>
              <Radio.Group
                value={state.mode}
                onChange={(e) => state.handleModeChange(e.target.value as HexDirectionMode)}
                buttonStyle="solid"
              >
                <Radio.Button value="encode">{t('base64.hexToB64')}</Radio.Button>
                <Radio.Button value="decode">{t('base64.b64ToHex')}</Radio.Button>
              </Radio.Group>
            </Space>
          </Col>

          <Col xs={24} sm={12}>
            {state.mode === 'decode' && (
              <Space align="center">
                <Text strong>{t('base64.hexFormatLabel')}</Text>
                <Radio.Group
                  value={state.spaceDelimited}
                  size="small"
                  onChange={(e) => state.handleSpaceDelimitedChange(e.target.value)}
                >
                  <Radio.Button value={true}>{t('base64.spaceSeparated')}</Radio.Button>
                  <Radio.Button value={false}>{t('base64.continuous')}</Radio.Button>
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
          message={t('base64.hexError')}
          description={state.error}
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{state.mode === 'encode' ? t('base64.hexInput') : t('base64.base64Input')}</Text>
                <Tag color={state.mode === 'encode' ? 'orange' : 'purple'}>
                  {t('base64.charsCount', { count: state.input.replace(/\s/g, '').length })}
                </Tag>
              </Space>
            }
            extra={
              <Button size="small" icon={<SwapOutlined />} onClick={state.handleSwap}>
                {t('base64.swap')}
              </Button>
            }
            className="editor-card"
          >
            <TextArea
              value={state.input}
              onChange={(e) => state.handleInputChange(e.target.value)}
              placeholder={
                state.mode === 'encode'
                  ? t('base64.hexPlaceholder')
                  : t('base64.b64ToHexPlaceholder')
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
                <Text strong>{state.mode === 'encode' ? t('base64.base64Output') : t('base64.hexOutput')}</Text>
                {state.output && (
                  <Tag color="cyan">{t('base64.charsCount', { count: state.output.replace(/\s/g, '').length })}</Tag>
                )}
              </Space>
            }
            extra={<CopyButton text={state.output} size="small" />}
            className="editor-card"
          >
            <TextArea
              value={state.output}
              readOnly
              placeholder={t('base64.resultPlaceholder')}
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
