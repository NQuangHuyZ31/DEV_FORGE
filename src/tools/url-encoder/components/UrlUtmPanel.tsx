import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { DEFAULT_UTM_BASE_URL, UTM_PRESETS } from '../configs/urlPresets'
import { buildUtmUrl } from '../utils/urlParser'
import { QrPreviewCard } from './QrPreviewCard'

const { Text } = Typography

export const UrlUtmPanel: React.FC = () => {
  const { t } = useTranslation()
  const [baseUrl, setBaseUrl] = useState(DEFAULT_UTM_BASE_URL)
  const [source, setSource] = useState('google')
  const [medium, setMedium] = useState('cpc')
  const [campaign, setCampaign] = useState('devforge_launch')
  const [term, setTerm] = useState('')
  const [content, setContent] = useState('')

  const result = useMemo(
    () => buildUtmUrl({ baseUrl, source, medium, campaign, term, content }),
    [baseUrl, campaign, content, medium, source, term],
  )

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={14}>
        <Card title={<Text strong>{t('urlEncoder.utmTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="small">
            <Space wrap size="small">
              <Text type="secondary">{t('urlEncoder.presets')}</Text>
              {UTM_PRESETS.map((p) => (
                <Button
                  key={p.label}
                  size="small"
                  onClick={() => {
                    setSource(p.source)
                    setMedium(p.medium)
                    setCampaign(p.campaign)
                  }}
                >
                  {p.label}
                </Button>
              ))}
            </Space>
            <div>
              <Text strong>{t('urlEncoder.baseUrlLabel')}</Text>
              <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://example.com/page" className="mt-1" />
            </div>
            <Row gutter={[12, 12]}>
              <Col xs={24} sm={12}>
                <Text strong>utm_source:</Text>
                <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="google, facebook..." className="mt-1" />
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>utm_medium:</Text>
                <Input value={medium} onChange={(e) => setMedium(e.target.value)} placeholder="cpc, email, referral..." className="mt-1" />
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>utm_campaign:</Text>
                <Input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="spring_sale..." className="mt-1" />
              </Col>
              <Col xs={24} sm={12}>
                <Text strong>utm_term:</Text>
                <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="optional keyword" className="mt-1" />
              </Col>
              <Col xs={24}>
                <Text strong>utm_content:</Text>
                <Input value={content} onChange={(e) => setContent(e.target.value)} placeholder="optional ad variant" className="mt-1" />
              </Col>
            </Row>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card
          title={<Text strong>{t('urlEncoder.generatedUtmTitle')}</Text>}
          extra={<CopyButton text={result.result} size="small" />}
        >
          {!result.success ? (
            <Alert type="warning" showIcon title={result.error} />
          ) : (
            <Space orientation="vertical" style={{ width: '100%' }} size="middle" align="center">
              <Input.TextArea value={result.result} readOnly rows={3} className="monospace-editor" />
              <QrPreviewCard value={result.result} size={172} filenameBase="devforge-utm-qr" />
            </Space>
          )}
        </Card>
      </Col>
    </Row>
  )
}
