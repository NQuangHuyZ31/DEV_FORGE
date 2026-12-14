import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, InputNumber, Row, Segmented, Space, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import type { CiStack, K8sCiKind, K8sConfig } from '../types/infra'
import { generateGithubActionsYaml, generateGitlabCiYaml, generateKubernetesYaml } from '../utils/k8sCiGenerators'

const { Text } = Typography

export const K8sCiPanel: React.FC = () => {
  const [kind, setKind] = useState<K8sCiKind>('k8s')
  const [ciStack, setCiStack] = useState<CiStack>('node')
  const [k8s, setK8s] = useState<K8sConfig>({
    appName: 'devforge-web',
    namespace: 'production',
    image: 'ghcr.io/devforge/web:latest',
    replicas: 2,
    port: 80,
    host: 'app.devforge.dev',
    includeIngress: true,
  })

  const output = useMemo(() => {
    if (kind === 'k8s') return generateKubernetesYaml(k8s)
    if (kind === 'github') return generateGithubActionsYaml(ciStack)
    return generateGitlabCiYaml(ciStack)
  }, [kind, ciStack, k8s])

  const fileName = kind === 'k8s' ? `${k8s.appName || 'app'}-k8s.yaml` : kind === 'github' ? 'ci.yml' : '.gitlab-ci.yml'

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Kubernetes &amp; CI/CD Generator</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented
              value={kind}
              onChange={(val) => setKind(val as K8sCiKind)}
              options={[
                { label: 'Kubernetes YAML', value: 'k8s' },
                { label: 'GitHub Actions', value: 'github' },
                { label: 'GitLab CI', value: 'gitlab' },
              ]}
            />

            {kind === 'k8s' ? (
              <>
                <Row gutter={12}>
                  <Col span={12}>
                    <Text strong>App Name:</Text>
                    <Input value={k8s.appName} onChange={(e) => setK8s({ ...k8s, appName: e.target.value })} className="mt-1" />
                  </Col>
                  <Col span={12}>
                    <Text strong>Namespace:</Text>
                    <Input value={k8s.namespace} onChange={(e) => setK8s({ ...k8s, namespace: e.target.value })} className="mt-1" />
                  </Col>
                </Row>
                <div>
                  <Text strong>Container Image:</Text>
                  <Input value={k8s.image} onChange={(e) => setK8s({ ...k8s, image: e.target.value })} className="mt-1" />
                </div>
                <Row gutter={12}>
                  <Col span={12}>
                    <Text strong>Replicas:</Text>
                    <InputNumber min={1} max={50} value={k8s.replicas} onChange={(v) => setK8s({ ...k8s, replicas: v ?? 1 })} style={{ width: '100%', marginTop: 4 }} />
                  </Col>
                  <Col span={12}>
                    <Text strong>Container Port:</Text>
                    <InputNumber min={1} max={65535} value={k8s.port} onChange={(v) => setK8s({ ...k8s, port: v ?? 80 })} style={{ width: '100%', marginTop: 4 }} />
                  </Col>
                </Row>
                <Checkbox checked={k8s.includeIngress} onChange={(e) => setK8s({ ...k8s, includeIngress: e.target.checked })}>
                  Include Ingress Manifest
                </Checkbox>
                {k8s.includeIngress && (
                  <Input value={k8s.host} onChange={(e) => setK8s({ ...k8s, host: e.target.value })} placeholder="Ingress host" />
                )}
              </>
            ) : (
              <div>
                <Text strong>Pipeline Stack:</Text>
                <div className="mt-2">
                  <Segmented
                    value={ciStack}
                    onChange={(val) => setCiStack(val as CiStack)}
                    options={[
                      { label: 'Node / Vite', value: 'node' },
                      { label: 'Laravel / PHP', value: 'laravel' },
                      { label: 'Docker Build', value: 'docker' },
                    ]}
                  />
                </div>
              </div>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card
          title={<Text strong>{fileName}</Text>}
          extra={
            <Space size="small">
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(output, fileName, 'text/yaml')}>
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
