import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, Col, Input, Row, Space, Switch, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CHMOD_PRESETS, SAMPLE_LINUX_COMMANDS } from '../configs/devopsPresets'
import { chmodToOctal, chmodToSymbolic, explainLinuxCommand, octalToChmod, type ChmodState } from '../utils/linuxUtils'
import { EditableOutput } from '@/core/components/common/EditableOutput'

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
  const [owner, setOwner] = useState('')
  const [octalDraft, setOctalDraft] = useState<string | null>(null)
  const [commandInput, setCommandInput] = useState(SAMPLE_LINUX_COMMANDS[0])

  const octal = useMemo(() => chmodToOctal(chmod), [chmod])
  const symbolic = useMemo(() => chmodToSymbolic(chmod), [chmod])
  const generatedCmd = useMemo(() => {
    const target = targetPath.trim() || '.'
    const flag = recursive ? '-R ' : ''
    const chmodLine = `chmod ${flag}${octal} ${target}`
    return owner.trim() ? `${chmodLine}\nchown ${flag}${owner.trim()} ${target}` : chmodLine
  }, [recursive, octal, targetPath, owner])
  const tokens = useMemo(() => explainLinuxCommand(commandInput), [commandInput])

  const toggleBit = (scope: keyof ChmodState, bit: 'r' | 'w' | 'x') => {
    setOctalDraft(null)
    setChmod((prev) => ({ ...prev, [scope]: { ...prev[scope], [bit]: !prev[scope][bit] } }))
  }

  const handleOctalInput = (raw: string) => {
    const cleaned = raw.replace(/[^0-7]/g, '').slice(0, 3)
    if (cleaned.length === 3) {
      const parsed = octalToChmod(cleaned)
      if (parsed) setChmod(parsed)
      setOctalDraft(null)
      return
    }
    setOctalDraft(cleaned)
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.chmodTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap size={4}>
              {CHMOD_PRESETS.map((p) => (
                <Button key={p.octal} size="small" type={octal === p.octal ? 'primary' : 'default'} onClick={() => { const next = octalToChmod(p.octal); if (next) setChmod(next); setOctalDraft(null) }}>
                  {p.label}
                </Button>
              ))}
            </Space>
            <Row gutter={8}>
              {(['owner', 'group', 'public'] as const).map((scope) => (
                <Col span={8} key={scope}>
                  <Card size="small" title={<Text strong>{t(`devopsCli.scopes.${scope}`)}</Text>}>
                    <Space orientation="vertical" size={4}>
                      <Checkbox checked={chmod[scope].r} onChange={() => toggleBit(scope, 'r')}>{t('devopsCli.readBit')}</Checkbox>
                      <Checkbox checked={chmod[scope].w} onChange={() => toggleBit(scope, 'w')}>{t('devopsCli.writeBit')}</Checkbox>
                      <Checkbox checked={chmod[scope].x} onChange={() => toggleBit(scope, 'x')}>{t('devopsCli.execBit')}</Checkbox>
                    </Space>
                  </Card>
                </Col>
              ))}
            </Row>
            <Space wrap align="center">
              <Tag color="blue">{t('devopsCli.octalLabel')} {octal}</Tag>
              <Tag color="purple">{t('devopsCli.symbolicLabel')} -{symbolic}</Tag>
              <Input
                size="small"
                style={{ width: 96 }}
                value={octalDraft ?? octal}
                onChange={(e) => handleOctalInput(e.target.value)}
                onBlur={() => setOctalDraft(null)}
                addonBefore="Octal"
                className="monospace-editor"
              />
              <Space size={4}><Text className="text-xs">{t('devopsCli.recursive')}</Text><Switch size="small" checked={recursive} onChange={setRecursive} /></Space>
            </Space>
            <Row gutter={8}>
              <Col xs={24} sm={12}>
                <Input value={targetPath} onChange={(e) => setTargetPath(e.target.value)} addonBefore={t('devopsCli.pathAddon')} />
              </Col>
              <Col xs={24} sm={12}>
                <Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="www-data:www-data" addonBefore="chown" />
              </Col>
            </Row>
            <EditableOutput value={generatedCmd} rows={owner.trim() ? 3 : 2} filename="permissions.sh" />
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.explainerTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap size={4}>
              {SAMPLE_LINUX_COMMANDS.map((cmd) => (
                <Button key={cmd} size="small" onClick={() => setCommandInput(cmd)}>{cmd.split(' ')[0]}</Button>
              ))}
            </Space>
            <Input value={commandInput} onChange={(e) => setCommandInput(e.target.value)} placeholder={t('devopsCli.cmdPlaceholder')} className="monospace-editor" />
            <Space orientation="vertical" style={{ width: '100%' }} size="small">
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
