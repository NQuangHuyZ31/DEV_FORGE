import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, InputNumber, Row, Segmented, Space, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import type { WebServerConfig, WebServerKind, WebServerMode } from '../types/infra'
import { generateWebServerConfig } from '../utils/webServerGenerators'

const { Text } = Typography

export const WebServerPanel: React.FC = () => {
  const [cfg, setCfg] = useState<WebServerConfig>({
    kind: 'nginx',
    mode: 'proxy',
    domain: 'api.devforge.dev',
    upstreamPort: 8000,
    rootPath: '/var/www/html/dist',
    enableSsl: true,
    enableGzip: true,
    enableCors: false,
  })

  const output = useMemo(() => generateWebServerConfig(cfg), [cfg])
  const fileName = cfg.kind === 'nginx' ? `${cfg.domain || 'site'}.nginx.conf` : `${cfg.domain || 'site'}.apache.conf`

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Web Server Config</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented
              value={cfg.kind}
              onChange={(val) => setCfg({ ...cfg, kind: val as WebServerKind })}
              options={[
                { label: 'Nginx', value: 'nginx' },
                { label: 'Apache VirtualHost', value: 'apache' },
              ]}
            />
            <Segmented
              value={cfg.mode}
              onChange={(val) => setCfg({ ...cfg, mode: val as WebServerMode })}
              options={[
                { label: 'Reverse Proxy', value: 'proxy' },
                { label: 'SPA / Static', value: 'spa' },
                { label: 'PHP-FPM', value: 'php' },
              ]}
            />
            <div>
              <Text strong>Domain (server_name):</Text>
              <Input value={cfg.domain} onChange={(e) => setCfg({ ...cfg, domain: e.target.value })} className="mt-1" />
            </div>
            {cfg.mode !== 'spa' && (
              <div>
                <Text strong>Upstream / FastCGI Port:</Text>
                <InputNumber min={1} max={65535} value={cfg.upstreamPort} onChange={(v) => setCfg({ ...cfg, upstreamPort: v ?? 8000 })} style={{ width: '100%', marginTop: 4 }} />
              </div>
            )}
            {cfg.mode !== 'proxy' && (
              <div>
                <Text strong>Document Root:</Text>
                <Input value={cfg.rootPath} onChange={(e) => setCfg({ ...cfg, rootPath: e.target.value })} className="mt-1" />
              </div>
            )}
            <Space wrap>
              <Checkbox checked={cfg.enableSsl} onChange={(e) => setCfg({ ...cfg, enableSsl: e.target.checked })}>HTTPS / SSL</Checkbox>
              {cfg.kind === 'nginx' && (
                <Checkbox checked={cfg.enableGzip} onChange={(e) => setCfg({ ...cfg, enableGzip: e.target.checked })}>Gzip</Checkbox>
              )}
              <Checkbox checked={cfg.enableCors} onChange={(e) => setCfg({ ...cfg, enableCors: e.target.checked })}>CORS Headers</Checkbox>
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card
          title={<Text strong>{cfg.kind === 'nginx' ? 'Nginx Configuration' : 'Apache VirtualHost'}</Text>}
          extra={
            <Space size="small">
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(output, fileName, 'text/plain')}>
                Download
              </Button>
              <CopyButton text={output} size="small" />
            </Space>
          }
        >
          <CodeEditor value={output} readOnly language="text" enableJsonLint={false} height="340px" />
        </Card>
      </Col>
    </Row>
  )
}
