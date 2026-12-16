import React, { useMemo, useState } from 'react'
import { Button, Card, Col, Input, InputNumber, Row, Segmented, Space, Typography, message } from 'antd'
import { DownloadOutlined, KeyOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { buildSshConfigSnippet, buildSshKeygenCommand, generateWebCryptoPemKeypair } from '../utils/sshUtils'

const { Text } = Typography

export const SshKeyPanel: React.FC = () => {
  const [algo, setAlgo] = useState<'ECDSA' | 'RSA'>('ECDSA')
  const [email, setEmail] = useState('dev@devforge.app')
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  const [generating, setGenerating] = useState(false)
  const [alias, setAlias] = useState('prod-api')
  const [hostName, setHostName] = useState('203.0.113.10')
  const [user, setUser] = useState('ubuntu')
  const [port, setPort] = useState(22)
  const [identityFile, setIdentityFile] = useState('~/.ssh/id_ed25519')

  const sshConfig = useMemo(() => buildSshConfigSnippet({ alias, hostName, user, port, identityFile }), [alias, hostName, user, port, identityFile])
  const keygenCmd = useMemo(() => buildSshKeygenCommand(email, algo === 'ECDSA' ? 'ed25519' : 'rsa'), [email, algo])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      setKeys(await generateWebCryptoPemKeypair(algo))
      message.success(`Generated ${algo} PEM keypair locally`)
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Key generation failed')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>Browser WebCrypto SSH / PEM Keypair</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap>
              <Segmented value={algo} onChange={(v) => setAlgo(v as 'ECDSA' | 'RSA')} options={[{ label: 'ECDSA (P-256)', value: 'ECDSA' }, { label: 'RSA (2048-bit)', value: 'RSA' }]} />
              <Button type="primary" icon={<KeyOutlined />} loading={generating} onClick={() => void handleGenerate()}>Generate Keypair</Button>
            </Space>
            <div>
              <div className="flex justify-between items-center mb-1"><Text type="secondary" className="text-xs">CLI Equivalent (Ed25519 / RSA):</Text><CopyButton text={keygenCmd} size="small" /></div>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Comment email..." className="mb-1" />
              <Input value={keygenCmd} readOnly className="monospace-editor text-xs" />
            </div>
            {keys && (
              <>
                <div>
                  <div className="flex justify-between items-center mb-1"><Text strong>Public Key (SPKI PEM)</Text><Space size={4}><CopyButton text={keys.publicKey} size="small" /><Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(keys.publicKey, 'id_devforge.pub.pem', 'text/plain')}>.pub</Button></Space></div>
                  <Input.TextArea rows={3} value={keys.publicKey} readOnly className="monospace-editor text-xs" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1"><Text strong>Private Key (PKCS#8 PEM)</Text><Space size={4}><CopyButton text={keys.privateKey} size="small" /><Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(keys.privateKey, 'id_devforge.pem', 'text/plain')}>.pem</Button></Space></div>
                  <Input.TextArea rows={4} value={keys.privateKey} readOnly className="monospace-editor text-xs" />
                </div>
              </>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Text strong>~/.ssh/config Builder</Text>} extra={<CopyButton text={sshConfig} size="small" />}>
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Row gutter={8}>
              <Col span={12}><Input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="Host alias" /></Col>
              <Col span={12}><Input value={hostName} onChange={(e) => setHostName(e.target.value)} placeholder="IP / Domain" /></Col>
            </Row>
            <Row gutter={8}>
              <Col span={10}><Input value={user} onChange={(e) => setUser(e.target.value)} placeholder="User" /></Col>
              <Col span={6}><InputNumber min={1} max={65535} value={port} onChange={(v) => setPort(v ?? 22)} style={{ width: '100%' }} /></Col>
              <Col span={8}><Input value={identityFile} onChange={(e) => setIdentityFile(e.target.value)} placeholder="Key path" /></Col>
            </Row>
            <Input.TextArea rows={7} value={sshConfig} readOnly className="monospace-editor text-xs" />
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
