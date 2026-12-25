import React, { useMemo, useState } from 'react'
import { Card, Checkbox, Col, Collapse, Input, InputNumber, Row, Select, Space, Tabs, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { DOCKERFILE_PRESET_OPTIONS, DOCKERFILE_STACK_DEFAULTS } from '../configs/infraPresets'
import type { DockerfileConfig, DockerfileStack, PackageManagerOption } from '../types/infra'
import { generateDockerfile, generateDockerignore } from '../utils/dockerGenerators'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const DockerfilePanel: React.FC = () => {
  const { t } = useTranslation()
  const [cfg, setCfg] = useState<DockerfileConfig>({
    stack: 'node', version: '22-alpine', port: 3000, workdir: '/app',
    multiStage: true, nonRoot: true, healthcheck: true, preset: 'default', packageManager: 'npm',
  })

  const output = useMemo(() => generateDockerfile(cfg), [cfg])
  const dockerignore = useMemo(() => generateDockerignore(cfg.stack), [cfg.stack])
  const presetOptions = DOCKERFILE_PRESET_OPTIONS[cfg.stack]

  const handleStackChange = (stack: DockerfileStack) => {
    const def = DOCKERFILE_STACK_DEFAULTS[stack]
    setCfg((prev) => ({
      ...prev, stack, version: def.version, port: def.port, preset: 'default',
      packageManager: stack === 'python' ? 'pip' : 'npm',
    }))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>{t('dockerInfra.dockerfileOptionsTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('dockerInfra.runtimeStackLabel')}</Text>
              <Select
                value={cfg.stack} onChange={handleStackChange} style={{ width: '100%', marginTop: 6 }}
                options={(Object.keys(DOCKERFILE_STACK_DEFAULTS) as DockerfileStack[]).map((k) => ({ value: k, label: DOCKERFILE_STACK_DEFAULTS[k].label }))}
              />
            </div>
            {(presetOptions || cfg.stack === 'node' || cfg.stack === 'python') && (
              <Row gutter={12}>
                {presetOptions && (
                  <Col span={cfg.stack === 'node' || cfg.stack === 'python' ? 14 : 24}>
                    <Text strong>{t('dockerInfra.frameworkPresetLabel')}</Text>
                    <Select value={cfg.preset ?? 'default'} onChange={(preset) => setCfg({ ...cfg, preset })} style={{ width: '100%', marginTop: 4 }} options={presetOptions} />
                  </Col>
                )}
                {(cfg.stack === 'node' || cfg.stack === 'python') && (
                  <Col span={presetOptions ? 10 : 24}>
                    <Text strong>{t('dockerInfra.packageMgrLabel')}</Text>
                    <Select
                      value={cfg.packageManager}
                      onChange={(packageManager: PackageManagerOption) => setCfg({ ...cfg, packageManager })}
                      style={{ width: '100%', marginTop: 4 }}
                      options={(cfg.stack === 'node' ? ['npm', 'pnpm', 'yarn', 'bun'] : ['pip', 'uv', 'poetry']).map((v) => ({ value: v, label: v }))}
                    />
                  </Col>
                )}
              </Row>
            )}
            <Row gutter={12}>
              <Col span={12}><Text strong>{t('dockerInfra.tagVersionLabel')}</Text><Input value={cfg.version} onChange={(e) => setCfg({ ...cfg, version: e.target.value })} className="mt-1" /></Col>
              <Col span={12}><Text strong>{t('dockerInfra.exposePortLabel')}</Text><InputNumber min={1} max={65535} value={cfg.port} onChange={(v) => setCfg({ ...cfg, port: v ?? 80 })} style={{ width: '100%', marginTop: 4 }} /></Col>
            </Row>
            <div><Text strong>{t('dockerInfra.workdirLabel')}</Text><Input value={cfg.workdir} onChange={(e) => setCfg({ ...cfg, workdir: e.target.value })} className="mt-1" /></div>
            <Space wrap>
              <Checkbox checked={cfg.multiStage} onChange={(e) => setCfg({ ...cfg, multiStage: e.target.checked })}>{t('dockerInfra.multiStageLabel')}</Checkbox>
              <Checkbox checked={cfg.nonRoot} onChange={(e) => setCfg({ ...cfg, nonRoot: e.target.checked })}>{t('dockerInfra.nonRootLabel')}</Checkbox>
              <Checkbox checked={cfg.healthcheck} onChange={(e) => setCfg({ ...cfg, healthcheck: e.target.checked })}>HEALTHCHECK</Checkbox>
            </Space>
            <Collapse
              size="small"
              items={[{
                key: 'adv',
                label: t('dockerInfra.advDockerfileLabel'),
                children: (
                  <Space orientation="vertical" style={{ width: '100%' }} size="small">
                    <Input value={cfg.systemPackages} onChange={(e) => setCfg({ ...cfg, systemPackages: e.target.value })} placeholder={t('dockerInfra.systemPackagesPlaceholder')} />
                    <Input.TextArea rows={2} value={cfg.buildArgs} onChange={(e) => setCfg({ ...cfg, buildArgs: e.target.value })} placeholder={t('dockerInfra.buildArgsPlaceholder')} />
                    <Input.TextArea rows={2} value={cfg.envVars} onChange={(e) => setCfg({ ...cfg, envVars: e.target.value })} placeholder={t('dockerInfra.envVarsPlaceholder')} />
                    <Input value={cfg.customCmd} onChange={(e) => setCfg({ ...cfg, customCmd: e.target.value })} placeholder={t('dockerInfra.customCmdPlaceholder')} />
                  </Space>
                ),
              }]}
            />
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title={<Text strong>{t('dockerInfra.generatedFilesTitle')}</Text>}>
          <Tabs
            size="small"
            items={[
              { key: 'dockerfile', label: 'Dockerfile', children: <EditableOutput variant="code" value={output} filename="Dockerfile" /> },
              { key: 'dockerignore', label: '.dockerignore', children: <EditableOutput variant="code" value={dockerignore} filename=".dockerignore" /> },
            ]}
          />
        </Card>
      </Col>
    </Row>
  )
}
