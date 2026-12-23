import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Empty, Input, Popconfirm, Row, Select, Space, Switch, Tag, Tooltip, Typography, message } from 'antd'
import { DeleteOutlined, PlusOutlined, QuestionCircleOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { opsApi } from '../services/opsApi'
import type { AlertWebhookItem, WebhookChannel } from '../types/ops'

const { Text } = Typography

export const WebhooksPanel: React.FC = () => {
  const { t } = useTranslation()
  const [webhooks, setWebhooks] = useState<AlertWebhookItem[]>([])
  const [name, setName] = useState('')
  const [channel, setChannel] = useState<WebhookChannel>('discord')
  const [target, setTarget] = useState('')
  const [chatId, setChatId] = useState('')
  const [notifyDown, setNotifyDown] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [title, setTitle] = useState('DevForge Alert')
  const [msgText, setMsgText] = useState('Deployment & health check OK.')
  const [sending, setSending] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await opsApi.listWebhooks()
        if (!cancelled) { setWebhooks(list); setSelectedId((prev) => prev ?? list[0]?.id ?? null) }
      } catch { /* ignore */ }
    })()
    return () => { cancelled = true }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const item = await opsApi.saveWebhook({ name, channel, target, chat_id: channel === 'telegram' ? chatId : undefined, notify_on_down: notifyDown })
      setWebhooks((p) => [item, ...p]); setSelectedId(item.id); setName(''); setTarget(''); setChatId('')
      message.success(t('opsHub.webhookSaved'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setSaving(false) }
  }

  const handleSend = async () => {
    if (!selectedId || !msgText.trim()) return
    setSending(true)
    try {
      await opsApi.sendWebhook(selectedId, title, msgText)
      message.success(t('opsHub.alertSent'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setSending(false) }
  }

  const handleToggle = async (id: number, enabled: boolean) => {
    setTogglingId(id)
    try {
      const updated = await opsApi.toggleWebhook(id, enabled)
      setWebhooks((p) => p.map((x) => (x.id === id ? updated : x)))
      message.success(t('opsHub.webhookToggled'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setTogglingId(null) }
  }

  const columns = [
    { title: t('opsHub.webhookName'), dataIndex: 'name', key: 'name' },
    { title: t('opsHub.channel'), dataIndex: 'channel', key: 'channel', width: 110, render: (v: string) => <Tag color="blue">{v.toUpperCase()}</Tag> },
    { title: t('opsHub.downAlert'), key: 'down', width: 110, render: (_: unknown, r: AlertWebhookItem) => <Switch size="small" checked={r.notify_on_down} loading={togglingId === r.id} onChange={(v) => void handleToggle(r.id, v)} /> },
    {
      title: t('common.actions'), key: 'act', width: 80,
      render: (_: unknown, r: AlertWebhookItem) => (
        <Popconfirm title={t('opsHub.deleteConfirm')} onConfirm={() => void opsApi.deleteWebhook(r.id).then(() => setWebhooks((p) => p.filter((x) => x.id !== r.id)))}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ]

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Space orientation="vertical" size="middle" className="w-full">
          <Card size="small" title={<Space><span>{t('opsHub.addWebhookTitle')}</span><Tooltip title={t('opsHub.webhookHint')}><QuestionCircleOutlined /></Tooltip></Space>}>
            <Space orientation="vertical" size="small" className="w-full">
              <Space wrap className="w-full">
                <Input placeholder={t('opsHub.webhookName')} value={name} onChange={(e) => setName(e.target.value)} style={{ width: 180 }} />
                <Select value={channel} onChange={setChannel} style={{ width: 140 }} options={[{ value: 'discord', label: 'Discord' }, { value: 'slack', label: 'Slack' }, { value: 'telegram', label: 'Telegram' }]} />
              </Space>
              <Input.Password placeholder={channel === 'telegram' ? 'Bot Token (123456:ABC...)' : 'https://discord.com/api/webhooks/...'} value={target} onChange={(e) => setTarget(e.target.value)} />
              {channel === 'telegram' && <Input placeholder="Telegram Chat ID (-100...)" value={chatId} onChange={(e) => setChatId(e.target.value)} />}
              <Space className="w-full justify-between">
                <Space size="small"><Switch checked={notifyDown} onChange={setNotifyDown} /><Text className="text-xs">{t('opsHub.notifyOnDownLabel')}</Text></Space>
                <Button type="primary" icon={<PlusOutlined />} loading={saving} onClick={() => void handleSave()}>{t('common.save')}</Button>
              </Space>
            </Space>
          </Card>
          <Card size="small" title={t('opsHub.webhooksList', { count: webhooks.length })}>
            {webhooks.length === 0 ? <Empty description={t('opsHub.noWebhooks')} /> : (
              <ResponsiveTable<AlertWebhookItem>
                rowKey="id" dataSource={webhooks} columns={columns} pagination={false}
                renderMobileCard={(r) => (
                  <div className="flex justify-between items-center gap-2">
                    <Space wrap size={6}><Text strong>{r.name}</Text><Tag color="blue" className="!m-0">{r.channel.toUpperCase()}</Tag><Switch size="small" checked={r.notify_on_down} loading={togglingId === r.id} onChange={(v) => void handleToggle(r.id, v)} /></Space>
                    <Popconfirm title={t('opsHub.deleteConfirm')} onConfirm={() => void opsApi.deleteWebhook(r.id).then(() => setWebhooks((p) => p.filter((x) => x.id !== r.id)))}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </div>
                )}
              />
            )}
          </Card>
        </Space>
      </Col>
      <Col xs={24} lg={11}>
        <Card size="small" title={t('opsHub.sendTestTitle')}>
          <Space orientation="vertical" size="small" className="w-full">
            <Select placeholder={t('opsHub.selectWebhook')} value={selectedId ?? undefined} onChange={setSelectedId} style={{ width: '100%' }} options={webhooks.map((w) => ({ value: w.id, label: `${w.name} (${w.channel.toUpperCase()})` }))} />
            <Input placeholder={t('opsHub.alertTitleLabel')} value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input.TextArea rows={4} placeholder={t('opsHub.alertMessageLabel')} value={msgText} onChange={(e) => setMsgText(e.target.value)} />
            <Button type="primary" icon={<SendOutlined />} loading={sending} disabled={!selectedId} onClick={() => void handleSend()}>{t('opsHub.sendAlertBtn')}</Button>
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
