import React, { useCallback, useEffect, useState } from 'react'
import { Button, Card, Empty, Input, Popconfirm, Space, Tag, Typography, message } from 'antd'
import { DeleteOutlined, PlusOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { opsApi } from '../services/opsApi'
import type { UptimeMonitorItem } from '../types/ops'

const { Text } = Typography

function daysUntil(iso: string | null): number | null {
  if (!iso) return null
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
}

export const UptimePanel: React.FC = () => {
  const { t } = useTranslation()
  const [monitors, setMonitors] = useState<UptimeMonitorItem[]>([])
  const [loading, setLoading] = useState(false)
  const [checkingId, setCheckingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setMonitors(await opsApi.listMonitors()) } catch { /* ignore */ } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await opsApi.listMonitors()
        if (!cancelled) setMonitors(list)
      } catch { /* ignore */ }
    })()
    return () => { cancelled = true }
  }, [])

  const handleAdd = async () => {
    if (!name.trim() || !url.trim()) return
    setSaving(true)
    try {
      const item = await opsApi.saveMonitor(name.trim(), url.trim())
      setMonitors((p) => [item, ...p]); setName(''); setUrl('')
      message.success(t('opsHub.monitorAdded'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.monitorError'))) } finally { setSaving(false) }
  }

  const handleCheck = async (id: number) => {
    setCheckingId(id)
    try {
      const updated = await opsApi.checkMonitor(id)
      setMonitors((p) => p.map((m) => (m.id === id ? updated : m)))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.monitorError'))) } finally { setCheckingId(null) }
  }

  const handleDelete = async (id: number) => {
    try {
      await opsApi.deleteMonitor(id)
      setMonitors((p) => p.filter((m) => m.id !== id))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.monitorError'))) }
  }

  const columns = [
    { title: t('opsHub.siteName'), dataIndex: 'name', key: 'name', render: (v: string, r: UptimeMonitorItem) => <div><Text strong>{v}</Text><Text type="secondary" className="block text-xs">{r.url}</Text></div> },
    {
      title: t('opsHub.status'), key: 'is_up', width: 130,
      render: (_: unknown, r: UptimeMonitorItem) => r.is_up === null
        ? <Tag>PENDING</Tag>
        : <Tag color={r.is_up ? 'green' : 'red'}>{r.is_up ? `UP (${r.last_status_code})` : (r.last_error || 'DOWN')}</Tag>,
    },
    { title: t('opsHub.latency'), key: 'lat', width: 100, render: (_: unknown, r: UptimeMonitorItem) => r.last_latency_ms !== null ? <Text className="font-mono text-xs">{r.last_latency_ms} ms</Text> : '-' },
    {
      title: 'SSL', key: 'ssl', width: 120,
      render: (_: unknown, r: UptimeMonitorItem) => {
        const d = daysUntil(r.ssl_expires_at)
        return d === null ? <Text type="secondary">-</Text> : <Tag color={d < 14 ? 'red' : 'blue'}>{d}d</Tag>
      },
    },
    {
      title: t('common.actions'), key: 'actions', width: 120,
      render: (_: unknown, r: UptimeMonitorItem) => (
        <Space size="small">
          <Button size="small" icon={<SyncOutlined spin={checkingId === r.id} />} onClick={() => void handleCheck(r.id)} />
          <Popconfirm title={t('opsHub.deleteConfirm')} onConfirm={() => void handleDelete(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Card size="small" title={t('opsHub.addMonitorTitle')} extra={<Button size="small" icon={<ReloadOutlined />} onClick={() => void load()} />}>
        <Space wrap className="w-full">
          <Input placeholder={t('opsHub.sitePlaceholder')} value={name} onChange={(e) => setName(e.target.value)} style={{ width: 200 }} />
          <Input placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} style={{ width: 280 }} />
          <Button type="primary" icon={<PlusOutlined />} loading={saving} onClick={() => void handleAdd()}>{t('opsHub.addAndCheck')}</Button>
        </Space>
      </Card>
      <Card size="small" title={t('opsHub.monitorsList', { count: monitors.length })}>
        {monitors.length === 0 ? <Empty description={t('opsHub.noMonitors')} /> : (
          <ResponsiveTable<UptimeMonitorItem>
            rowKey="id" loading={loading} dataSource={monitors} columns={columns} pagination={false}
            renderMobileCard={(r) => (
              <div className="flex justify-between items-center gap-2">
                <div><Text strong>{r.name}</Text><Text type="secondary" className="block text-xs">{r.url}</Text></div>
                <Space><Tag color={r.is_up ? 'green' : 'red'}>{r.is_up ? 'UP' : 'DOWN'}</Tag><Button size="small" icon={<SyncOutlined />} onClick={() => void handleCheck(r.id)} /></Space>
              </div>
            )}
          />
        )}
      </Card>
    </Space>
  )
}
