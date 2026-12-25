import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, InputNumber, Row, Select, Space, Switch, Tabs, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { COMPOSE_SERVICE_OPTIONS } from '../configs/infraPresets'
import type { ComposeConfig, ComposeServiceKey } from '../types/infra'
import { generateComposeEnv, generateDockerCompose } from '../utils/dockerGenerators'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const DockerComposePanel: React.FC = () => {
  const { t } = useTranslation()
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
        <Card title={<Text strong>{t('dockerInfra.composeServicesTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('dockerInfra.stackPresetsLabel')}</Text>
              <Space wrap size={4} className="mt-1">
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 8000, services: ['app', 'postgres', 'redis', 'mailpit', 'nginx'] })}>Laravel Fullstack</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 3000, services: ['app', 'mongodb', 'redis', 'minio'] })}>Node + Mongo + S3</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 3000, services: ['app', 'postgres', 'rabbitmq', 'redis'] })}>Microservices</Button>
                <Button size="small" onClick={() => setCfg({ ...cfg, appPort: 80, services: ['nginx', 'adminer'] })}>Nginx + Adminer</Button>
              </Space>
            </div>
            <Row gutter={12}>
              <Col span={12}><Text strong>{t('dockerInfra.projectPrefixLabel')}</Text><Input value={cfg.projectName} onChange={(e) => setCfg({ ...cfg, projectName: e.target.value })} className="mt-1" /></Col>
              <Col span={12}><Text strong>{t('dockerInfra.appPortLabel')}</Text><InputNumber min={1} max={65535} value={cfg.appPort} onChange={(v) => setCfg({ ...cfg, appPort: v ?? 3000 })} style={{ width: '100%', marginTop: 4 }} /></Col>
            </Row>
            <Row gutter={12}>
              <Col span={14}><Text strong>{t('dockerInfra.appImageLabel')}</Text><Input value={cfg.appImage} onChange={(e) => setCfg({ ...cfg, appImage: e.target.value })} className="mt-1" /></Col>
              <Col span={10}>
                <Text strong>{t('dockerInfra.restartPolicyLabel')}</Text>
                <Select
                  value={cfg.restartPolicy} onChange={(restartPolicy) => setCfg({ ...cfg, restartPolicy })} style={{ width: '100%', marginTop: 4 }}
                  options={[{ value: 'unless-stopped', label: 'unless-stopped' }, { value: 'always', label: 'always' }, { value: 'no', label: 'no' }]}
                />
              </Col>
            </Row>
            <div>
              <Text strong>{t('dockerInfra.includedServicesLabel')}</Text>
              <div className="mt-2">
                <Checkbox.Group value={cfg.services} onChange={(vals) => setCfg({ ...cfg, services: vals as ComposeServiceKey[] })} options={COMPOSE_SERVICE_OPTIONS} />
              </div>
            </div>
            <Space wrap>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.includeHealthchecks)} onChange={(v) => setCfg({ ...cfg, includeHealthchecks: v })} /><Text className="text-xs">{t('dockerInfra.healthchecksLabel')}</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.namedNetwork)} onChange={(v) => setCfg({ ...cfg, namedNetwork: v })} /><Text className="text-xs">{t('dockerInfra.namedNetworkLabel')}</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.useEnvFile)} onChange={(v) => setCfg({ ...cfg, useEnvFile: v })} /><Text className="text-xs">{t('dockerInfra.envFileLabel')}</Text></Space>
              <Space size={4}><Switch size="small" checked={Boolean(cfg.resourceLimits)} onChange={(v) => setCfg({ ...cfg, resourceLimits: v })} /><Text className="text-xs">{t('dockerInfra.resourceLimitsLabel')}</Text></Space>
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title={<Text strong>{t('dockerInfra.generatedComposeTitle')}</Text>}>
          <Tabs
            size="small"
            items={[
              { key: 'compose', label: 'docker-compose.yml', children: <EditableOutput variant="code" value={output} filename="docker-compose.yml" mimeType="text/yaml" /> },
              { key: 'env', label: '.env.example', children: <EditableOutput variant="code" value={envOutput} filename=".env.example" /> },
            ]}
          />
        </Card>
      </Col>
    </Row>
  )
}
