import React, { useEffect, useState } from 'react'
import { Button, Card, Checkbox, Col, Empty, Input, Popconfirm, Row, Select, Space, Switch, Tag, Tooltip, Typography, message } from 'antd'
import { DeleteOutlined, PlusOutlined, QuestionCircleOutlined, SendOutlined, SettingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { opsApi } from '../services/opsApi'
import { WEBHOOK_EVENT_DEFS, type AlertWebhookItem, type WebhookChannel, type WebhookEventCategory } from '../types/ops'
import { WebhookConfigModal } from './WebhookConfigModal'

const { Text } = Typography
const DEFAULT_EVENTS: WebhookEventCategory[] = ['uptime', 'ssl', 'deploy', 'sentry']

export const WebhooksPanel: React.FC = () => {
  const { t } = useTranslation()
  const [webhooks, setWebhooks] = useState<AlertWebhookItem[]>([])
  const [name, setName] = useState('')
  const [channel, setChannel] = useState<WebhookChannel>('discord')
  const [target, setTarget] = useState('')
  const [chatId, setChatId] = useState('')
  const [notifyDown, setNotifyDown] = useState(true)
  const [events, setEvents] = useState<WebhookEventCategory[]>(DEFAULT_EVENTS)
  const [saving, setSaving] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [title, setTitle] = useState('DevForge Alert')
  const [msgText, setMsgText] = useState('Deployment & health check OK.')
  const [sending, setSending] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [editingHook, setEditingHook] = useState<AlertWebhookItem | null>(null)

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
      const item = await opsApi.saveWebhook({ name, channel, target, chat_id: channel === 'telegram' ? chatId : undefined, notify_on_down: notifyDown, events })
      setWebhooks((p) => [item, ...p]); setSelectedId(item.id); setName(''); setTarget(''); setChatId(''); setEvents(DEFAULT_EVENTS)
      message.success(t('opsHub.webhookSaved'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setSaving(false) }
  }

  const handleToggle = async (id: number, enabled: boolean) => {
    setTogglingId(id)
    try {
      const updated = await opsApi.toggleWebhook(id, enabled)
      setWebhooks((p) => p.map((x) => (x.id === id ? updated : x)))
      message.success(t('opsHub.webhookToggled'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setTogglingId(null) }
  }

  const handleSaveConfig = async (id: number, enabled: boolean, evts: WebhookEventCategory[]) => {
    setSaving(true)
    try {
      const updated = await opsApi.updateWebhookConfig(id, { notify_on_down: enabled, events: evts })
      setWebhooks((p) => p.map((x) => (x.id === id ? updated : x)))
      setEditingHook(null); message.success(t('opsHub.webhookToggled'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.webhookError'))) } finally { setSaving(false) }
  }

  const columns = [
    {
      title: t('opsHub.webhookName'), key: 'name',
      render: (_: unknown, r: AlertWebhookItem) => (
        <div><Text strong>{r.name}</Text><div className="flex flex-wrap gap-1 mt-1">{(r.events ?? DEFAULT_EVENTS).map((ev) => <Tag key={ev} className="!m-0 !text-[10px]">{ev.toUpperCase()}</Tag>)}</div></div>
      ),
    },
    { title: t('opsHub.channel'), dataIndex: 'channel', key: 'channel', width: 100, render: (v: string) => <Tag color="blue">{v.toUpperCase()}</Tag> },
    { title: t('opsHub.downAlert'), key: 'down', width: 85, render: (_: unknown, r: AlertWebhookItem) => <Switch size="small" checked={r.notify_on_down} loading={togglingId === r.id} onChange={(v) => void handleToggle(r.id, v)} /> },
    {
      title: t('common.actions'), key: 'act', width: 95,
      render: (_: unknown, r: AlertWebhookItem) => (
        <Space size={4}>
          <Button size="small" icon={<SettingOutlined />} onClick={() => setEditingHook(r)} />
          <Popconfirm title={t('opsHub.deleteConfirm')} onConfirm={() => void opsApi.deleteWebhook(r.id).then(() => setWebhooks((p) => p.filter((x) => x.id !== r.id)))}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={13}>
          <Space orientation="vertical" size="middle" className="w-full">
            <Card size="small" title={<Space><span>{t('opsHub.addWebhookTitle')}</span><Tooltip title={t('opsHub.webhookHint')}><QuestionCircleOutlined /></Tooltip></Space>}>
              <Space orientation="vertical" size="small" className="w-full">
                <div className="flex flex-col sm:flex-row gap-2 w-full">
                  <Input placeholder={t('opsHub.webhookName')} value={name} onChange={(e) => setName(e.target.value)} className="w-full sm:w-[180px]" />
                  <Select value={channel} onChange={setChannel} className="w-full sm:w-[140px]" options={[{ value: 'discord', label: 'Discord' }, { value: 'slack', label: 'Slack' }, { value: 'telegram', label: 'Telegram' }]} />
                </div>
                <Input.Password name="webhook-target-secret" autoComplete="new-password" data-lpignore="true" placeholder={channel === 'telegram' ? 'Bot Token (123456:ABC...)' : 'https://discord.com/api/webhooks/...'} value={target} onChange={(e) => setTarget(e.target.value)} />
                {channel === 'telegram' && <Input placeholder="Telegram Chat ID (-100...)" value={chatId} onChange={(e) => setChatId(e.target.value)} />}
                <Checkbox.Group value={events} onChange={(v) => setEvents(v as WebhookEventCategory[])} options={WEBHOOK_EVENT_DEFS.map((d) => ({ value: d.value, label: d.value.toUpperCase() }))} />
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 w-full">
                  <div className="flex items-start sm:items-center gap-2 min-w-0">
                    <Switch checked={notifyDown} onChange={setNotifyDown} className="shrink-0 mt-0.5 sm:mt-0" />
                    <Text className="text-xs leading-snug">{t('opsHub.notifyOnDownLabel')}</Text>
                  </div>
                  <Button type="primary" icon={<PlusOutlined />} loading={saving} onClick={() => void handleSave()} className="w-full sm:w-auto shrink-0">{t('common.save')}</Button>
                </div>
              </Space>
            </Card>
            <Card size="small" title={t('opsHub.webhooksList', { count: webhooks.length })}>
              {webhooks.length === 0 ? <Empty description={t('opsHub.noWebhooks')} /> : (
                <ResponsiveTable<AlertWebhookItem>
                  rowKey="id" dataSource={webhooks} columns={columns} pagination={false}
                  renderMobileCard={(r) => (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <Text strong className="break-words">{r.name}</Text>
                          <Tag color="blue" className="!m-0">{r.channel.toUpperCase()}</Tag>
                        </div>
                        <Space size={4} className="shrink-0">
                          <Switch size="small" checked={r.notify_on_down} loading={togglingId === r.id} onChange={(v) => void handleToggle(r.id, v)} />
                          <Button size="small" icon={<SettingOutlined />} onClick={() => setEditingHook(r)} />
                          <Popconfirm title={t('opsHub.deleteConfirm')} onConfirm={() => void opsApi.deleteWebhook(r.id).then(() => setWebhooks((p) => p.filter((x) => x.id !== r.id)))}><Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm>
                        </Space>
                      </div>
                      <Space wrap size={4}>{(r.events ?? DEFAULT_EVENTS).map((ev) => <Tag key={ev} className="!m-0 !text-[10px]">{ev.toUpperCase()}</Tag>)}</Space>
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
              <Button type="primary" icon={<SendOutlined />} loading={sending} disabled={!selectedId} onClick={() => {
                setSending(true)
                void opsApi.sendWebhook(selectedId!, title, msgText).then(() => message.success(t('opsHub.alertSent'))).catch((e) => message.error(extractApiErrorMessage(e, t('opsHub.webhookError')))).finally(() => setSending(false))
              }}>{t('opsHub.sendAlertBtn')}</Button>
            </Space>
          </Card>
        </Col>
      </Row>
      <WebhookConfigModal key={editingHook?.id ?? 'closed'} webhook={editingHook} saving={saving} onCancel={() => setEditingHook(null)} onSave={(id, en, evs) => void handleSaveConfig(id, en, evs)} />
    </>
  )
}
