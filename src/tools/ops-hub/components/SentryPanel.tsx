import React, { useCallback, useEffect, useState } from 'react'
import { Button, Card, Empty, Input, Select, Space, Tag, Tooltip, Typography, message } from 'antd'
import { CheckOutlined, DisconnectOutlined, EyeInvisibleOutlined, LinkOutlined, QuestionCircleOutlined, ReloadOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { saveStoredSentrySdk } from '@/core/services/telemetry/sentryRuntime'
import { opsApi } from '../services/opsApi'
import type { SentryIssueItem, SentryProjectItem, SentryStatus } from '../types/ops'
import { SentrySdkCard } from './SentrySdkCard'
import { SentryWebhookCard } from './SentryWebhookCard'

const { Text } = Typography

export const SentryPanel: React.FC = () => {
  const { t } = useTranslation()
  const [status, setStatus] = useState<SentryStatus>({ connected: false, org_slug: null, base_url: null })
  const [token, setToken] = useState('')
  const [orgSlug, setOrgSlug] = useState('')
  const [baseUrl, setBaseUrl] = useState('https://sentry.io')
  const [projects, setProjects] = useState<SentryProjectItem[]>([])
  const [project, setProject] = useState('')
  const [issueFilter, setIssueFilter] = useState('unresolved')
  const [issues, setIssues] = useState<SentryIssueItem[]>([])
  const [loading, setLoading] = useState(false)

  const loadIssues = useCallback(async (proj: string, st: string) => {
    setLoading(true)
    try { setIssues(await opsApi.sentryIssues(proj, st)) } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.sentryError'))) } finally { setLoading(false) }
  }, [t])

  const loadInit = useCallback(async () => {
    try {
      const s = await opsApi.sentryStatus()
      setStatus(s)
      if (s.connected) {
        const projs = await opsApi.sentryProjects()
        setProjects(projs)
        await loadIssues('', 'unresolved')
      }
    } catch { /* ignore */ }
  }, [loadIssues])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const s = await opsApi.sentryStatus()
        if (cancelled) return
        setStatus(s)
        if (s.connected) {
          saveStoredSentrySdk(Boolean(s.sdk_enabled), s.frontend_dsn ?? null)
          const [projs, iss] = await Promise.all([opsApi.sentryProjects(), opsApi.sentryIssues('', 'unresolved')])
          if (!cancelled) { setProjects(projs); setIssues(iss) }
        }
      } catch { /* ignore */ }
    })()
    return () => { cancelled = true }
  }, [])

  const handleConnect = async () => {
    setLoading(true)
    try {
      const s = await opsApi.connectSentry(token, orgSlug, baseUrl)
      setStatus(s); setToken(''); message.success(t('opsHub.sentryConnected'))
      await loadInit()
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.sentryError'))) } finally { setLoading(false) }
  }

  const handleStatus = async (issueId: string, next: 'resolved' | 'ignored' | 'unresolved') => {
    try {
      await opsApi.updateSentryIssue(issueId, next)
      setIssues((p) => p.filter((i) => i.id !== issueId)); message.success(t('opsHub.issueUpdated'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.sentryError'))) }
  }

  if (!status.connected) {
    return (
      <Card size="small" title={<Space><span>{t('opsHub.connectSentry')}</span><Tooltip title={t('opsHub.sentryTokenHint')}><QuestionCircleOutlined /></Tooltip></Space>}>
        <Space orientation="vertical" size="small" className="w-full max-w-lg">
          <Input.Password name="sentry-auth-token" autoComplete="new-password" data-lpignore="true" placeholder="Sentry Auth Token (sntrys_...)" value={token} onChange={(e) => setToken(e.target.value)} />
          <Input placeholder={t('opsHub.sentryOrgPlaceholder')} value={orgSlug} onChange={(e) => setOrgSlug(e.target.value)} />
          <Input placeholder="https://sentry.io" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          <Button type="primary" icon={<LinkOutlined />} loading={loading} onClick={() => void handleConnect()}>{t('integrations.connectBtn')}</Button>
        </Space>
      </Card>
    )
  }

  const renderActions = (r: SentryIssueItem) => (
    <Space size={4}>
      {r.status === 'unresolved' ? (
        <>
          <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => void handleStatus(r.id, 'resolved')}>{t('opsHub.resolveBtn')}</Button>
          <Button size="small" icon={<EyeInvisibleOutlined />} onClick={() => void handleStatus(r.id, 'ignored')} />
        </>
      ) : (
        <Button size="small" onClick={() => void handleStatus(r.id, 'unresolved')}>{t('opsHub.unresolveBtn')}</Button>
      )}
    </Space>
  )

  const columns = [
    { title: 'Issue', key: 'title', render: (_: unknown, r: SentryIssueItem) => <div><a href={r.permalink} target="_blank" rel="noreferrer" className="font-medium">{r.shortId}: {r.title}</a><Text type="secondary" className="block text-xs">{r.culprit}</Text></div> },
    { title: 'Level', dataIndex: 'level', key: 'level', width: 90, render: (v: string) => <Tag color={v === 'fatal' || v === 'error' ? 'red' : 'orange'}>{v}</Tag> },
    { title: 'Events', key: 'count', width: 90, render: (_: unknown, r: SentryIssueItem) => <Text className="text-xs font-mono">{r.count} ({r.userCount}u)</Text> },
    { title: t('common.actions'), key: 'act', width: 150, render: (_: unknown, r: SentryIssueItem) => renderActions(r) },
  ]

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Card size="small">
        <Space wrap className="w-full justify-between">
          <Space wrap>
            <Tag color="purple">{status.org_slug}</Tag>
            <Select style={{ width: 240 }} value={project} onChange={(v) => { setProject(v); void loadIssues(v, issueFilter) }} options={[{ value: '', label: t('opsHub.allProjects') }, ...projects.map((p) => ({ value: p.slug, label: `${p.name} (#${p.id})` }))]} />
            <Select style={{ width: 140 }} value={issueFilter} onChange={(v) => { setIssueFilter(v); void loadIssues(project, v) }} options={[{ value: 'unresolved', label: 'Unresolved' }, { value: 'resolved', label: 'Resolved' }, { value: 'ignored', label: 'Ignored' }]} />
            <Button size="small" icon={<ReloadOutlined />} onClick={() => void loadIssues(project, issueFilter)} />
            <Button size="small" icon={<SendOutlined />} disabled={issues.length === 0} onClick={() => void opsApi.notifySentry(project).then(() => message.success(t('opsHub.alertSent'))).catch((e) => message.error(extractApiErrorMessage(e, t('opsHub.sentryError'))))}>
              {t('opsHub.sendToWebhook')}
            </Button>
          </Space>
          <Button size="small" danger icon={<DisconnectOutlined />} onClick={() => void opsApi.disconnectSentry().then(() => { saveStoredSentrySdk(false, null); setStatus({ connected: false, org_slug: null, base_url: null }) })}>{t('integrations.disconnect')}</Button>
        </Space>
      </Card>
      <SentrySdkCard
        key={`${status.sdk_enabled}-${status.frontend_dsn ?? ''}`}
        initialEnabled={Boolean(status.sdk_enabled)}
        initialDsn={status.frontend_dsn ?? ''}
        selectedProject={project}
        onSaved={(en, dsn) => setStatus((prev) => ({ ...prev, sdk_enabled: en, frontend_dsn: dsn }))}
      />
      <SentryWebhookCard
        webhookUrl={status.webhook_url ?? ''}
        onRotated={(url) => setStatus((prev) => ({ ...prev, webhook_url: url }))}
      />
      <Card size="small" title={t('opsHub.sentryIssuesTitle', { count: issues.length })}>
        {issues.length === 0 ? <Empty description={t('opsHub.noIssues')} /> : (
          <ResponsiveTable<SentryIssueItem>
            rowKey="id" loading={loading} dataSource={issues} columns={columns} pagination={{ pageSize: 15, hideOnSinglePage: true }}
            renderMobileCard={(r) => (
              <div className="flex flex-col gap-1.5">
                <a href={r.permalink} target="_blank" rel="noreferrer" className="font-medium text-xs">{r.shortId}: {r.title}</a>
                <div className="flex justify-between items-center gap-2">
                  <Space size={4}><Tag color={r.level === 'fatal' || r.level === 'error' ? 'red' : 'orange'} className="!m-0">{r.level}</Tag><Text className="text-xs font-mono">{r.count} ({r.userCount}u)</Text></Space>
                  {renderActions(r)}
                </div>
              </div>
            )}
          />
        )}
      </Card>
    </Space>
  )
}
