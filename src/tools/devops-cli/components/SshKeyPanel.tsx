import React, { useMemo, useState } from 'react'
import { Button, Card, Col, Input, InputNumber, Row, Segmented, Space, Switch, Typography, message } from 'antd'
import { DownloadOutlined, KeyOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { buildSshConfigSnippet, buildSshCopyIdCommand, buildSshKeygenCommand, generateWebCryptoPemKeypair } from '../utils/sshUtils'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const SshKeyPanel: React.FC = () => {
  const { t } = useTranslation()
  const [algo, setAlgo] = useState<'ECDSA' | 'RSA'>('ECDSA')
  const [email, setEmail] = useState('dev@devforge.app')
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  const [generating, setGenerating] = useState(false)
  const [alias, setAlias] = useState('prod-api')
  const [hostName, setHostName] = useState('203.0.113.10')
  const [user, setUser] = useState('ubuntu')
  const [port, setPort] = useState(22)
  const [identityFile, setIdentityFile] = useState('~/.ssh/id_ed25519')
  const [proxyJump, setProxyJump] = useState('')
  const [forwardAgent, setForwardAgent] = useState(false)
  const [serverAliveInterval, setServerAliveInterval] = useState(60)

  const sshConfig = useMemo(
    () => buildSshConfigSnippet({ alias, hostName, user, port, identityFile, proxyJump, forwardAgent, serverAliveInterval }),
    [alias, hostName, user, port, identityFile, proxyJump, forwardAgent, serverAliveInterval]
  )
  const keygenCmd = useMemo(() => buildSshKeygenCommand(email, algo === 'ECDSA' ? 'ed25519' : 'rsa'), [email, algo])
  const copyIdCmd = useMemo(() => buildSshCopyIdCommand(user, hostName, port, identityFile), [user, hostName, port, identityFile])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      setKeys(await generateWebCryptoPemKeypair(algo))
      message.success(t('devopsCli.generatedSuccess', { algo }))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('devopsCli.genFailed'))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.sshKeypairTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap>
              <Segmented value={algo} onChange={(v) => setAlgo(v as 'ECDSA' | 'RSA')} options={[{ label: 'ECDSA (P-256)', value: 'ECDSA' }, { label: 'RSA (2048-bit)', value: 'RSA' }]} />
              <Button type="primary" icon={<KeyOutlined />} loading={generating} onClick={() => void handleGenerate()}>{t('devopsCli.generateKeypair')}</Button>
            </Space>
            <div>
              <Text type="secondary" className="text-xs block mb-1">{t('devopsCli.cliEquivalent')}</Text>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('devopsCli.commentEmailPlaceholder')} className="mb-2" />
              <EditableOutput value={keygenCmd} rows={2} />
            </div>
            <div>
              <Text type="secondary" className="text-xs block mb-1">{t('devopsCli.sshCopyIdLabel', { defaultValue: 'Copy Public Key (ssh-copy-id)' })}</Text>
              <EditableOutput value={copyIdCmd} rows={2} />
            </div>
            {keys && (
              <>
                <div>
                  <div className="flex justify-between items-center mb-1"><Text strong>{t('devopsCli.publicKeyLabel')}</Text><Space size={4}><CopyButton text={keys.publicKey} size="small" /><Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(keys.publicKey, 'id_devforge.pub.pem', 'text/plain')}>.pub</Button></Space></div>
                  <Input.TextArea rows={3} value={keys.publicKey} readOnly className="monospace-editor text-xs" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1"><Text strong>{t('devopsCli.privateKeyLabel')}</Text><Space size={4}><CopyButton text={keys.privateKey} size="small" /><Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(keys.privateKey, 'id_devforge.pem', 'text/plain')}>.pem</Button></Space></div>
                  <Input.TextArea rows={4} value={keys.privateKey} readOnly className="monospace-editor text-xs" />
                </div>
              </>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.sshConfigTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="small">
            <Row gutter={8}>
              <Col span={12}><Input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder={t('devopsCli.hostAlias')} /></Col>
              <Col span={12}><Input value={hostName} onChange={(e) => setHostName(e.target.value)} placeholder={t('devopsCli.ipDomain')} /></Col>
            </Row>
            <Row gutter={8}>
              <Col span={10}><Input value={user} onChange={(e) => setUser(e.target.value)} placeholder={t('devopsCli.userPlaceholder')} /></Col>
              <Col span={6}><InputNumber min={1} max={65535} value={port} onChange={(v) => setPort(v ?? 22)} style={{ width: '100%' }} /></Col>
              <Col span={8}><Input value={identityFile} onChange={(e) => setIdentityFile(e.target.value)} placeholder={t('devopsCli.keyPathPlaceholder')} /></Col>
            </Row>
            <Row gutter={8} align="middle">
              <Col span={10}><Input value={proxyJump} onChange={(e) => setProxyJump(e.target.value)} placeholder={t('devopsCli.proxyJumpPlaceholder', { defaultValue: 'ProxyJump (bastion)' })} /></Col>
              <Col span={7}><InputNumber min={0} max={3600} value={serverAliveInterval} onChange={(v) => setServerAliveInterval(v ?? 0)} style={{ width: '100%' }} addonAfter="s" /></Col>
              <Col span={7} className="flex items-center gap-2">
                <Switch size="small" checked={forwardAgent} onChange={setForwardAgent} />
                <Text className="text-xs">ForwardAgent</Text>
              </Col>
            </Row>
            <EditableOutput value={sshConfig} rows={9} filename="ssh_config" />
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
