import React, { useMemo, useState } from 'react'
import { Card, Checkbox, Col, Collapse, Input, InputNumber, Row, Segmented, Select, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { CiPipelineConfig, CiStack, K8sCiKind, K8sConfig, K8sServiceType } from '../types/infra'
import { generateGithubActionsYaml, generateGitlabCiYaml, generateKubernetesYaml } from '../utils/k8sCiGenerators'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const K8sCiPanel: React.FC = () => {
  const { t } = useTranslation()
  const [kind, setKind] = useState<K8sCiKind>('k8s')
  const [ci, setCi] = useState<CiPipelineConfig>({
    stack: 'node', branch: 'main', registry: 'ghcr', runLint: true, runTests: true, deployTarget: 'none', nodeManager: 'npm',
  })
  const [k8s, setK8s] = useState<K8sConfig>({
    appName: 'devforge-web', namespace: 'production', image: 'ghcr.io/devforge/web:latest',
    replicas: 2, port: 80, host: 'app.devforge.dev', includeIngress: true,
    serviceType: 'ClusterIP', includeProbes: true, healthPath: '/health', includeResources: true,
    cpuLimit: '500m', memoryLimit: '512Mi', includeHpa: false, hpaMin: 2, hpaMax: 8, hpaCpuTarget: 75,
    includeConfigMap: false, envConfig: 'APP_ENV=production\nLOG_LEVEL=info', enableTls: true,
  })

  const output = useMemo(() => {
    if (kind === 'k8s') return generateKubernetesYaml(k8s)
    if (kind === 'github') return generateGithubActionsYaml(ci)
    return generateGitlabCiYaml(ci)
  }, [kind, ci, k8s])

  const fileName = kind === 'k8s' ? `${k8s.appName || 'app'}-k8s.yaml` : kind === 'github' ? 'ci.yml' : '.gitlab-ci.yml'

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title={<Text strong>{t('dockerInfra.k8sCiTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <div className="overflow-x-auto max-w-full">
              <Segmented
                value={kind} onChange={(val) => setKind(val as K8sCiKind)}
                options={[{ label: 'Kubernetes YAML', value: 'k8s' }, { label: 'GitHub Actions', value: 'github' }, { label: 'GitLab CI', value: 'gitlab' }]}
              />
            </div>
            {kind === 'k8s' ? (
              <>
                <Row gutter={12}>
                  <Col span={12}><Text strong>{t('dockerInfra.appNameLabel')}</Text><Input value={k8s.appName} onChange={(e) => setK8s({ ...k8s, appName: e.target.value })} className="mt-1" /></Col>
                  <Col span={12}><Text strong>{t('dockerInfra.namespaceLabel')}</Text><Input value={k8s.namespace} onChange={(e) => setK8s({ ...k8s, namespace: e.target.value })} className="mt-1" /></Col>
                </Row>
                <div><Text strong>{t('dockerInfra.containerImageLabel')}</Text><Input value={k8s.image} onChange={(e) => setK8s({ ...k8s, image: e.target.value })} className="mt-1" /></div>
                <Row gutter={12}>
                  <Col span={8}><Text strong>{t('dockerInfra.replicasLabel')}</Text><InputNumber min={1} max={50} value={k8s.replicas} onChange={(v) => setK8s({ ...k8s, replicas: v ?? 1 })} style={{ width: '100%', marginTop: 4 }} /></Col>
                  <Col span={8}><Text strong>{t('dockerInfra.portLabel')}</Text><InputNumber min={1} max={65535} value={k8s.port} onChange={(v) => setK8s({ ...k8s, port: v ?? 80 })} style={{ width: '100%', marginTop: 4 }} /></Col>
                  <Col span={8}>
                    <Text strong>{t('dockerInfra.serviceLabel')}</Text>
                    <Select value={k8s.serviceType} onChange={(serviceType: K8sServiceType) => setK8s({ ...k8s, serviceType })} style={{ width: '100%', marginTop: 4 }} options={['ClusterIP', 'LoadBalancer', 'NodePort'].map((v) => ({ value: v, label: v }))} />
                  </Col>
                </Row>
                <Space wrap>
                  <Checkbox checked={Boolean(k8s.includeProbes)} onChange={(e) => setK8s({ ...k8s, includeProbes: e.target.checked })}>Probes</Checkbox>
                  <Checkbox checked={Boolean(k8s.includeResources)} onChange={(e) => setK8s({ ...k8s, includeResources: e.target.checked })}>Resources</Checkbox>
                  <Checkbox checked={Boolean(k8s.includeHpa)} onChange={(e) => setK8s({ ...k8s, includeHpa: e.target.checked })}>HPA</Checkbox>
                  <Checkbox checked={Boolean(k8s.includeConfigMap)} onChange={(e) => setK8s({ ...k8s, includeConfigMap: e.target.checked })}>ConfigMap</Checkbox>
                  <Checkbox checked={k8s.includeIngress} onChange={(e) => setK8s({ ...k8s, includeIngress: e.target.checked })}>Ingress</Checkbox>
                  {k8s.includeIngress && <Checkbox checked={Boolean(k8s.enableTls)} onChange={(e) => setK8s({ ...k8s, enableTls: e.target.checked })}>TLS (cert-manager)</Checkbox>}
                </Space>
                <Collapse
                  size="small"
                  items={[{
                    key: 'k8s-adv', label: t('dockerInfra.advK8sLabel'),
                    children: (
                      <Space orientation="vertical" style={{ width: '100%' }} size="small">
                        {k8s.includeIngress && <Input value={k8s.host} onChange={(e) => setK8s({ ...k8s, host: e.target.value })} placeholder={t('dockerInfra.ingressHostPlaceholder')} />}
                        {k8s.includeProbes && <Input value={k8s.healthPath} onChange={(e) => setK8s({ ...k8s, healthPath: e.target.value })} placeholder={t('dockerInfra.healthPathPlaceholder')} />}
                        {k8s.includeConfigMap && <Input.TextArea rows={2} value={k8s.envConfig} onChange={(e) => setK8s({ ...k8s, envConfig: e.target.value })} placeholder="KEY=VALUE" />}
                      </Space>
                    ),
                  }]}
                />
              </>
            ) : (
              <>
                <div>
                  <Text strong>{t('dockerInfra.pipelineStackLabel')}</Text>
                  <Select
                    value={ci.stack} onChange={(stack: CiStack) => setCi({ ...ci, stack })} style={{ width: '100%', marginTop: 4 }}
                    options={[{ value: 'node', label: 'Node / Vite' }, { value: 'laravel', label: 'Laravel / PHP' }, { value: 'python', label: 'Python / FastAPI' }, { value: 'go', label: 'Go' }, { value: 'docker', label: 'Docker Build & Push' }]}
                  />
                </div>
                <Row gutter={12}>
                  <Col span={12}><Text strong>{t('dockerInfra.branchLabel')}</Text><Input value={ci.branch} onChange={(e) => setCi({ ...ci, branch: e.target.value })} className="mt-1" /></Col>
                  {ci.stack === 'node' && (
                    <Col span={12}><Text strong>{t('dockerInfra.packageMgrLabel')}</Text><Select value={ci.nodeManager} onChange={(nodeManager) => setCi({ ...ci, nodeManager })} style={{ width: '100%', marginTop: 4 }} options={['npm', 'pnpm', 'yarn'].map((v) => ({ value: v, label: v }))} /></Col>
                  )}
                  {ci.stack === 'docker' && (
                    <Col span={12}><Text strong>{t('dockerInfra.registryLabel')}</Text><Select value={ci.registry} onChange={(registry) => setCi({ ...ci, registry })} style={{ width: '100%', marginTop: 4 }} options={[{ value: 'ghcr', label: 'GHCR (ghcr.io)' }, { value: 'dockerhub', label: 'Docker Hub' }]} /></Col>
                  )}
                </Row>
                <Space wrap>
                  <Checkbox checked={Boolean(ci.runLint)} onChange={(e) => setCi({ ...ci, runLint: e.target.checked })}>{t('dockerInfra.runLintLabel')}</Checkbox>
                  <Checkbox checked={Boolean(ci.runTests)} onChange={(e) => setCi({ ...ci, runTests: e.target.checked })}>{t('dockerInfra.runTestsLabel')}</Checkbox>
                </Space>
                {kind === 'github' && (
                  <div>
                    <Text strong>{t('dockerInfra.deployStepLabel')}</Text>
                    <Select value={ci.deployTarget} onChange={(deployTarget) => setCi({ ...ci, deployTarget })} style={{ width: '100%', marginTop: 4 }} options={[{ value: 'none', label: t('dockerInfra.deployNone') }, { value: 'ssh', label: 'SSH + Docker Compose' }, { value: 'webhook', label: 'Webhook (curl POST)' }]} />
                  </div>
                )}
              </>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title={<Text strong>{kind === 'k8s' ? t('dockerInfra.k8sManifestsTitle') : kind === 'github' ? t('dockerInfra.githubActionsTitle') : t('dockerInfra.gitlabCiTitle')}</Text>}>
          <EditableOutput variant="code" value={output} filename={fileName} mimeType="text/yaml" />
        </Card>
      </Col>
    </Row>
  )
}
