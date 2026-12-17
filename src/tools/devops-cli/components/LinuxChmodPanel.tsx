import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, Row, Space, Switch, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { CHMOD_PRESETS, SAMPLE_LINUX_COMMANDS } from '../configs/devopsPresets'
import { chmodToOctal, chmodToSymbolic, explainLinuxCommand, octalToChmod, type ChmodState } from '../utils/linuxUtils'

const { Text } = Typography

const INITIAL_CHMOD: ChmodState = {
  owner: { r: true, w: true, x: true },
  group: { r: true, w: false, x: true },
  public: { r: true, w: false, x: true },
}

export const LinuxChmodPanel: React.FC = () => {
  const { t } = useTranslation()
  const [chmod, setChmod] = useState<ChmodState>(INITIAL_CHMOD)
  const [recursive, setRecursive] = useState(false)
  const [targetPath, setTargetPath] = useState('/var/www/html')
  const [commandInput, setCommandInput] = useState(SAMPLE_LINUX_COMMANDS[0])

  const octal = useMemo(() => chmodToOctal(chmod), [chmod])
  const symbolic = useMemo(() => chmodToSymbolic(chmod), [chmod])
  const generatedCmd = `chmod ${recursive ? '-R ' : ''}${octal} ${targetPath.trim() || '.'}`
  const tokens = useMemo(() => explainLinuxCommand(commandInput), [commandInput])

  const toggleBit = (scope: keyof ChmodState, bit: 'r' | 'w' | 'x') => {
    setChmod((prev) => ({ ...prev, [scope]: { ...prev[scope], [bit]: !prev[scope][bit] } }))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.chmodTitle')}</Text>} extra={<CopyButton text={generatedCmd} size="small" />}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap size={4}>
              {CHMOD_PRESETS.map((p) => (
                <Button key={p.octal} size="small" type={octal === p.octal ? 'primary' : 'default'} onClick={() => { const next = octalToChmod(p.octal); if (next) setChmod(next) }}>
                  {p.label}
                </Button>
              ))}
            </Space>
            <Row gutter={8}>
              {(['owner', 'group', 'public'] as const).map((scope) => (
                <Col span={8} key={scope}>
                  <Card size="small" title={<Text strong>{t(`devopsCli.scopes.${scope}`)}</Text>}>
                    <Space direction="vertical" size={4}>
                      <Checkbox checked={chmod[scope].r} onChange={() => toggleBit(scope, 'r')}>{t('devopsCli.readBit')}</Checkbox>
                      <Checkbox checked={chmod[scope].w} onChange={() => toggleBit(scope, 'w')}>{t('devopsCli.writeBit')}</Checkbox>
                      <Checkbox checked={chmod[scope].x} onChange={() => toggleBit(scope, 'x')}>{t('devopsCli.execBit')}</Checkbox>
                    </Space>
                  </Card>
                </Col>
              ))}
            </Row>
            <Space wrap>
              <Tag color="blue">{t('devopsCli.octalLabel')} {octal}</Tag>
              <Tag color="purple">{t('devopsCli.symbolicLabel')} -{symbolic}</Tag>
              <Space size={4}><Text className="text-xs">{t('devopsCli.recursive')}</Text><Switch size="small" checked={recursive} onChange={setRecursive} /></Space>
            </Space>
            <Input value={targetPath} onChange={(e) => setTargetPath(e.target.value)} addonBefore={t('devopsCli.pathAddon')} />
            <Input value={generatedCmd} readOnly className="monospace-editor" />
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.explainerTitle')}</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap size={4}>
              {SAMPLE_LINUX_COMMANDS.map((cmd) => (
                <Button key={cmd} size="small" onClick={() => setCommandInput(cmd)}>{cmd.split(' ')[0]}</Button>
              ))}
            </Space>
            <Input value={commandInput} onChange={(e) => setCommandInput(e.target.value)} placeholder={t('devopsCli.cmdPlaceholder')} className="monospace-editor" />
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              {tokens.map((t, idx) => (
                <div key={`${t.token}-${idx}`} className="flex items-center justify-between gap-2 p-2 rounded border border-black/10 dark:border-white/10">
                  <Tag color="cyan" className="monospace-editor !m-0">{t.token}</Tag>
                  <Text className="text-xs text-right">{t.explanation}</Text>
                </div>
              ))}
            </Space>
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
