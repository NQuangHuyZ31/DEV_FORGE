import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, InputNumber, Row, Select, Space, Switch, Tabs, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { COMPOSE_SERVICE_OPTIONS } from '../configs/infraPresets'
import type { ComposeConfig, ComposeServiceKey } from '../types/infra'
import { generateComposeEnv, generateDockerCompose } from '../utils/dockerGenerators'

const { Text } = Typography

export const DockerComposePanel: React.FC = () => {
  const [cfg, setCfg] = useState<ComposeConfig>({
    projectName: 'devforge',
    appImage: 'devforge-app:latest',
    appPort: 3000,
    services: ['app', 'postgres', 'redis'],
    restartPolicy: 'unless-stopped',
    includeHealthchecks: true,
    namedNetwork: true,
    useEnvFile: true,
    resourceLimits: false,
  })

  const output = useMemo(() => generateDockerCompose(cfg), [cfg])
  const envOutput = useMemo(() => generateComposeEnv(cfg), [cfg])

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Docker Compose Services</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>Stack Presets:</Text>
              <Space wrap size={4} className="mt-1">
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 8000, services: ['app', 'postgres', 'redis', 'mailpit', 'nginx'] })}>Laravel Fullstack</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 3000, services: ['app', 'mongodb', 'redis', 'minio'] })}>Node + Mongo + S3</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 3000, services: ['app', 'postgres', 'rabbitmq', 'redis'] })}>Microservices</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 80, services: ['nginx', 'adminer'] })}>Nginx + Adminer</Button>
              </Space>
            </div>
            <Row gutter={12}>
              <Col span={12}><Text strong>Project Prefix:</Text><Input value={cfg.projectName} onChange={(e) => setCfg({ ...cfg, projectName: e.target.value })} className="mt-1" /></Col>
              <Col span={12}><Text strong>App Port:</Text><InputNumber min={1} max={65535} value={cfg.appPort} onChange={(v) => setCfg({ ...cfg, appPort: v ?? 3000 })} style={{ width: '100%', marginTop: 4 }} /></Col>
            </Row>
            <Row gutter={12}>
              <Col span={14}><Text strong>App Image:</Text><Input value={cfg.appImage} onChange={(e) => setCfg({ ...cfg, appImage: e.target.value })} className="mt-1" /></Col>
              <Col span={10}>
                <Text strong>Restart Policy:</Text>
                <Select
                  value={cfg.restartPolicy} onChange={(restartPolicy) => setCfg({ ...cfg, restartPolicy })} style={{ width: '100%', marginTop: 4 }}
                  options={[{ value: 'unless-stopped', label: 'unless-stopped' }, { value: 'always', label: 'always' }, { value: 'no', label: 'no' }]}
                />
              </Col>
            </Row>
            <div>
              <Text strong>Included Services:</Text>
              <div className="mt-2">
                <Checkbox.Group value={cfg.services} onChange={(vals) => setCfg({ ...cfg, services: vals as ComposeServiceKey[] })} options={COMPOSE_SERVICE_OPTIONS} />
              </div>
            </div>
            <Space wrap>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.includeHealthchecks)} onChange={(v) => setCfg({ ...cfg, includeHealthchecks: v })} /><Text className="text-xs">Healthchecks</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.namedNetwork)} onChange={(v) => setCfg({ ...cfg, namedNetwork: v })} /><Text className="text-xs">Named Network</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.useEnvFile)} onChange={(v) => setCfg({ ...cfg, useEnvFile: v })} /><Text className="text-xs">.env File</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.resourceLimits)} onChange={(v) => setCfg({ ...cfg, resourceLimits: v })} /><Text className="text-xs">CPU/RAM Limits</Text></Space>
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title={<Text strong>Generated Compose Stack</Text>}>
          <Tabs
            size="small"
            items={[
              {
                key: 'compose', label: 'docker-compose.yml',
                children: (
                  <>
                    <Space size="small" className="mb-2">
                      <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(output, 'docker-compose.yml', 'text/yaml')}>Download</Button>
                      <CopyButton text={output} size="small" />
                    </Space>
                    <CodeEditor value={output} readOnly language="text" enableJsonLint={false} height="340px" />
                  </>
                ),
              },
              {
                key: 'env', label: '.env.example',
                children: (
                  <>
                    <Space size="small" className="mb-2">
                      <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(envOutput, '.env.example', 'text/plain')}>Download</Button>
                      <CopyButton text={envOutput} size="small" />
                    </Space>
                    <CodeEditor value={envOutput} readOnly language="text" enableJsonLint={false} height="340px" />
                  </>
                ),
              },
            ]}
          />
        </Card>
      </Col>
    </Row>
  )
}
