import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, InputNumber, Row, Select, Space, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { DOCKERFILE_STACK_DEFAULTS } from '../configs/infraPresets'
import type { DockerfileConfig, DockerfileStack } from '../types/infra'
import { generateDockerfile } from '../utils/dockerGenerators'

const { Text } = Typography

export const DockerfilePanel: React.FC = () => {
  const [cfg, setCfg] = useState<DockerfileConfig>({
    stack: 'node',
    version: '22-alpine',
    port: 3000,
    workdir: '/app',
    multiStage: true,
    nonRoot: true,
    healthcheck: true,
  })

  const output = useMemo(() => generateDockerfile(cfg), [cfg])

  const handleStackChange = (stack: DockerfileStack) => {
    const def = DOCKERFILE_STACK_DEFAULTS[stack]
    setCfg((prev) => ({ ...prev, stack, version: def.version, port: def.port }))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Dockerfile Options</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>Runtime Stack:</Text>
              <Select
                value={cfg.stack}
                onChange={handleStackChange}
                style={{ width: '100%', marginTop: 6 }}
                options={(Object.keys(DOCKERFILE_STACK_DEFAULTS) as DockerfileStack[]).map((k) => ({
                  value: k,
                  label: DOCKERFILE_STACK_DEFAULTS[k].label,
                }))}
              />
            </div>
            <Row gutter={12}>
              <Col span={12}>
                <Text strong>Tag / Version:</Text>
                <Input value={cfg.version} onChange={(e) => setCfg({ ...cfg, version: e.target.value })} className="mt-1" />
              </Col>
              <Col span={12}>
                <Text strong>Expose Port:</Text>
                <InputNumber min={1} max={65535} value={cfg.port} onChange={(v) => setCfg({ ...cfg, port: v ?? 80 })} style={{ width: '100%', marginTop: 4 }} />
              </Col>
            </Row>
            <div>
              <Text strong>Working Directory:</Text>
              <Input value={cfg.workdir} onChange={(e) => setCfg({ ...cfg, workdir: e.target.value })} className="mt-1" />
            </div>
            <Space wrap>
              <Checkbox checked={cfg.multiStage} onChange={(e) => setCfg({ ...cfg, multiStage: e.target.checked })}>Multi-stage</Checkbox>
              <Checkbox checked={cfg.nonRoot} onChange={(e) => setCfg({ ...cfg, nonRoot: e.target.checked })}>Non-root User</Checkbox>
              <Checkbox checked={cfg.healthcheck} onChange={(e) => setCfg({ ...cfg, healthcheck: e.target.checked })}>HEALTHCHECK</Checkbox>
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card
          title={<Text strong>Generated Dockerfile</Text>}
          extra={
            <Space size="small">
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(output, 'Dockerfile', 'text/plain')}>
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
