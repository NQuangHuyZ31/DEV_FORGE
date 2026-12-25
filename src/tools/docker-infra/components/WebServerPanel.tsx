import React, { useMemo, useState } from 'react'
import { Card, Checkbox, Col, Input, InputNumber, Radio, Row, Segmented, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { WebServerConfig, WebServerKind, WebServerMode } from '../types/infra'
import { generateWebServerConfig } from '../utils/webServerGenerators'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const WebServerPanel: React.FC = () => {
  const { t } = useTranslation()
  const [cfg, setCfg] = useState<WebServerConfig>({
    kind: 'nginx',
    mode: 'hybrid',
    domain: 'app.devforge.dev',
    upstreamPort: 8000,
    rootPath: '/var/www/html/dist',
    enableSsl: true,
    enableGzip: true,
    enableCors: false,
    apiPrefix: '/api',
    enableWebSocket: true,
    enableSecurityHeaders: true,
    enableStaticCache: true,
    maxBodySizeMb: 25,
  })

  const output = useMemo(() => generateWebServerConfig(cfg), [cfg])
  const fileName = cfg.kind === 'nginx' ? `${cfg.domain || 'site'}.nginx.conf` : `${cfg.domain || 'site'}.apache.conf`

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>{t('dockerInfra.webServerTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Segmented
              value={cfg.kind} onChange={(val) => setCfg({ ...cfg, kind: val as WebServerKind })}
              options={[{ label: 'Nginx', value: 'nginx' }, { label: 'Apache VirtualHost', value: 'apache' }]}
            />
            <Radio.Group
              value={cfg.mode}
              onChange={(e) => setCfg({ ...cfg, mode: e.target.value as WebServerMode })}
              optionType="button"
              buttonStyle="solid"
              size="small"
              className="flex flex-wrap gap-y-1.5"
              options={[
                { label: 'SPA + /api Hybrid', value: 'hybrid' },
                { label: 'Reverse Proxy', value: 'proxy' },
                { label: 'SPA / Static', value: 'spa' },
                { label: 'PHP-FPM', value: 'php' },
              ]}
            />
            <Row gutter={12}>
              <Col span={14}><Text strong>{t('dockerInfra.domainLabel')}</Text><Input value={cfg.domain} onChange={(e) => setCfg({ ...cfg, domain: e.target.value })} className="mt-1" /></Col>
              {cfg.kind === 'nginx' && (
                <Col span={10}><Text strong>{t('dockerInfra.maxBodyLabel')}</Text><InputNumber min={0} max={2048} value={cfg.maxBodySizeMb} onChange={(v) => setCfg({ ...cfg, maxBodySizeMb: v ?? 0 })} style={{ width: '100%', marginTop: 4 }} /></Col>
              )}
            </Row>
            {cfg.mode !== 'spa' && (
              <Row gutter={12}>
                <Col span={cfg.mode === 'hybrid' ? 12 : 24}>
                  <Text strong>{t('dockerInfra.upstreamPortLabel')}</Text>
                  <InputNumber min={1} max={65535} value={cfg.upstreamPort} onChange={(v) => setCfg({ ...cfg, upstreamPort: v ?? 8000 })} style={{ width: '100%', marginTop: 4 }} />
                </Col>
                {cfg.mode === 'hybrid' && (
                  <Col span={12}>
                    <Text strong>{t('dockerInfra.apiPrefixLabel')}</Text>
                    <Input value={cfg.apiPrefix} onChange={(e) => setCfg({ ...cfg, apiPrefix: e.target.value })} className="mt-1" placeholder="/api" />
                  </Col>
                )}
              </Row>
            )}
            {cfg.mode !== 'proxy' && (
              <div><Text strong>{t('dockerInfra.docRootLabel')}</Text><Input value={cfg.rootPath} onChange={(e) => setCfg({ ...cfg, rootPath: e.target.value })} className="mt-1" /></div>
            )}
            <Space wrap>
              <Checkbox checked={cfg.enableSsl} onChange={(e) => setCfg({ ...cfg, enableSsl: e.target.checked })}>HTTPS / SSL</Checkbox>
              {cfg.kind === 'nginx' && <Checkbox checked={cfg.enableGzip} onChange={(e) => setCfg({ ...cfg, enableGzip: e.target.checked })}>Gzip</Checkbox>}
              {(cfg.mode === 'proxy' || cfg.mode === 'hybrid') && cfg.kind === 'nginx' && (
                <Checkbox checked={Boolean(cfg.enableWebSocket)} onChange={(e) => setCfg({ ...cfg, enableWebSocket: e.target.checked })}>WebSocket</Checkbox>
              )}
              <Checkbox checked={Boolean(cfg.enableSecurityHeaders)} onChange={(e) => setCfg({ ...cfg, enableSecurityHeaders: e.target.checked })}>{t('dockerInfra.securityHeadersLabel')}</Checkbox>
              {cfg.kind === 'nginx' && (cfg.mode === 'spa' || cfg.mode === 'hybrid') && (
                <Checkbox checked={Boolean(cfg.enableStaticCache)} onChange={(e) => setCfg({ ...cfg, enableStaticCache: e.target.checked })}>{t('dockerInfra.staticCacheLabel')}</Checkbox>
              )}
              <Checkbox checked={cfg.enableCors} onChange={(e) => setCfg({ ...cfg, enableCors: e.target.checked })}>CORS</Checkbox>
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title={<Text strong>{cfg.kind === 'nginx' ? t('dockerInfra.nginxConfigTitle') : t('dockerInfra.apacheConfigTitle')}</Text>}>
          <EditableOutput variant="code" value={output} filename={fileName} />
        </Card>
      </Col>
    </Row>
  )
}
