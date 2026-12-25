import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, Radio, Row, Space, Typography } from 'antd'
import { CheckOutlined, EditOutlined, UndoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { DockerCliAction, DockerCommandConfig } from '../types/infra'
import { generateDockerCommand } from '../utils/dockerGenerators'

const { Text } = Typography

export const DockerCommandPanel: React.FC = () => {
  const { t } = useTranslation()
  const [cfg, setCfg] = useState<DockerCommandConfig>({
    action: 'run',
    imageOrContainer: 'nginx',
    tag: '1.27-alpine',
    containerName: 'web-proxy',
    hostPort: '8080',
    containerPort: '80',
    volume: './html:/usr/share/nginx/html:ro',
    envPair: 'NODE_ENV=production',
    detached: true,
    removeOnExit: false,
    interactive: false,
  })

  const command = useMemo(() => generateDockerCommand(cfg), [cfg])
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [prevCmd, setPrevCmd] = useState(command)
  if (command !== prevCmd) { setPrevCmd(command); setDraft(null); setEditing(false) }
  const activeCommand = draft ?? command

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <Card title={<Text strong>{t('dockerInfra.cliBuilderTitle')}</Text>}>
        <Space orientation="vertical" style={{ width: '100%' }} size="middle">
          <Radio.Group
            value={cfg.action}
            onChange={(e) => setCfg({ ...cfg, action: e.target.value as DockerCliAction })}
            optionType="button"
            buttonStyle="solid"
            size="small"
            className="flex flex-wrap gap-y-1.5"
            options={[
              { label: 'docker run', value: 'run' },
              { label: 'docker build', value: 'build' },
              { label: 'docker exec', value: 'exec' },
              { label: 'docker logs', value: 'logs' },
              { label: 'docker cp', value: 'cp' },
              { label: 'compose up', value: 'compose-up' },
              { label: 'compose down', value: 'compose-down' },
              { label: 'compose logs', value: 'compose-logs' },
              { label: 'system prune', value: 'prune' },
            ]}
          />

          {cfg.action !== 'prune' && cfg.action !== 'compose-up' && cfg.action !== 'compose-down' && (
            <Row gutter={[12, 12]}>
              <Col xs={24} sm={8}>
                <Text strong>{t('dockerInfra.imageTargetLabel')}</Text>
                <Input value={cfg.imageOrContainer} onChange={(e) => setCfg({ ...cfg, imageOrContainer: e.target.value })} className="mt-1" />
              </Col>
              <Col xs={24} sm={8}>
                <Text strong>{t('dockerInfra.tagLabel')}</Text>
                <Input value={cfg.tag} onChange={(e) => setCfg({ ...cfg, tag: e.target.value })} className="mt-1" />
              </Col>
              <Col xs={24} sm={8}>
                <Text strong>{t('dockerInfra.containerNameLabel')}</Text>
                <Input value={cfg.containerName} onChange={(e) => setCfg({ ...cfg, containerName: e.target.value })} className="mt-1" />
              </Col>
              {cfg.action === 'run' && (
                <>
                  <Col xs={12} sm={6}>
                    <Text strong>{t('dockerInfra.hostPortLabel')}</Text>
                    <Input value={cfg.hostPort} onChange={(e) => setCfg({ ...cfg, hostPort: e.target.value })} className="mt-1" />
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text strong>{t('dockerInfra.containerPortLabel')}</Text>
                    <Input value={cfg.containerPort} onChange={(e) => setCfg({ ...cfg, containerPort: e.target.value })} className="mt-1" />
                  </Col>
                  <Col xs={24} sm={6}>
                    <Text strong>{t('dockerInfra.volumeLabel')}</Text>
                    <Input value={cfg.volume} onChange={(e) => setCfg({ ...cfg, volume: e.target.value })} className="mt-1" />
                  </Col>
                  <Col xs={24} sm={6}>
                    <Text strong>{t('dockerInfra.envLabel')}</Text>
                    <Input value={cfg.envPair} onChange={(e) => setCfg({ ...cfg, envPair: e.target.value })} className="mt-1" />
                  </Col>
                </>
              )}
            </Row>
          )}

          <Space wrap>
            <Checkbox checked={cfg.detached} onChange={(e) => setCfg({ ...cfg, detached: e.target.checked })}>{t('dockerInfra.detachedLabel')}</Checkbox>
            <Checkbox checked={cfg.removeOnExit} onChange={(e) => setCfg({ ...cfg, removeOnExit: e.target.checked })}>{t('dockerInfra.autoRemoveLabel')}</Checkbox>
            <Checkbox checked={cfg.interactive} onChange={(e) => setCfg({ ...cfg, interactive: e.target.checked })}>{t('dockerInfra.interactiveLabel')}</Checkbox>
          </Space>
        </Space>
      </Card>

      <Card
        title={<Text strong>{t('dockerInfra.generatedCmdTitle')}</Text>}
        extra={
          <Space size="small" wrap>
            <Button size="small" type={editing ? 'primary' : 'default'} icon={editing ? <CheckOutlined /> : <EditOutlined />} onClick={() => { if (!editing && draft === null) setDraft(command); setEditing((p) => !p) }}>
              {editing ? t('dockerInfra.doneBtn', { defaultValue: 'Done' }) : t('dockerInfra.editBtn', { defaultValue: 'Edit' })}
            </Button>
            {draft !== null && draft !== command && (
              <Button size="small" icon={<UndoOutlined />} onClick={() => { setDraft(null); setEditing(false) }}>
                {t('dockerInfra.resetBtn', { defaultValue: 'Reset' })}
              </Button>
            )}
            <CopyButton text={activeCommand} size="small" label={t('dockerInfra.copyCmdLabel')} />
          </Space>
        }
      >
        {editing ? (
          <Input.TextArea rows={2} value={activeCommand} onChange={(e) => setDraft(e.target.value)} className="monospace-editor" />
        ) : (
          <pre className="monospace-editor p-3 rounded border border-black/10 dark:border-white/10 overflow-x-auto text-sm m-0">
            {activeCommand}
          </pre>
        )}
      </Card>
    </Space>
  )
}
