import React from 'react'
import { Card, Space, Typography, Radio, Row, Col, Switch } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Base64Variant, Base64LineWrap } from '@/tools/base64/utils/base64'
import type { DirectionMode } from '../hooks/useBase64Text'

const { Text } = Typography

interface Base64TextConfigBarProps {
  mode: DirectionMode
  variant: Base64Variant
  padding: boolean
  lineWrap: Base64LineWrap
  onModeChange: (mode: DirectionMode) => void
  onVariantChange: (variant: Base64Variant) => void
  onPaddingChange: (padding: boolean) => void
  onLineWrapChange: (wrap: Base64LineWrap) => void
}

export const Base64TextConfigBar: React.FC<Base64TextConfigBarProps> = ({
  mode,
  variant,
  padding,
  lineWrap,
  onModeChange,
  onVariantChange,
  onPaddingChange,
  onLineWrapChange,
}) => {
  const { t } = useTranslation()
  return (
  <Card style={{ marginBottom: 16 }} size="small" className="config-card">
    <Row gutter={[16, 12]} align="middle">
      <Col xs={24} md={8}>
        <Space size="middle" align="center">
          <Text strong>{t('base64.modeLabel')}</Text>
          <Radio.Group
            value={mode}
            onChange={(e) => onModeChange(e.target.value as DirectionMode)}
            buttonStyle="solid"
          >
            <Radio.Button value="encode">{t('base64.encode')}</Radio.Button>
            <Radio.Button value="decode">{t('base64.decode')}</Radio.Button>
          </Radio.Group>
        </Space>
      </Col>

      <Col xs={24} md={16}>
        <Space wrap size="middle">
          <Space align="center">
            <Text strong>{t('base64.variantLabel')}</Text>
            <Radio.Group
              value={variant}
              size="small"
              onChange={(e) => onVariantChange(e.target.value as Base64Variant)}
            >
              <Radio.Button value="standard">{t('base64.standard')}</Radio.Button>
              <Radio.Button value="base64url">{t('base64.base64url')}</Radio.Button>
            </Radio.Group>
          </Space>

          {mode === 'encode' && (
            <Space align="center">
              <Text strong>{t('base64.paddingLabel')}</Text>
              <Switch checked={padding} size="small" onChange={onPaddingChange} />
            </Space>
          )}

          {mode === 'encode' && (
            <Space align="center">
              <Text strong>{t('base64.lineWrapLabel')}</Text>
              <Radio.Group
                value={lineWrap}
                size="small"
                onChange={(e) => onLineWrapChange(e.target.value as Base64LineWrap)}
              >
                <Radio.Button value={0}>{t('base64.none')}</Radio.Button>
                <Radio.Button value={64}>64 (PEM)</Radio.Button>
                <Radio.Button value={76}>76 (MIME)</Radio.Button>
              </Radio.Group>
            </Space>
          )}
        </Space>
      </Col>
    </Row>
  </Card>
  )
}
