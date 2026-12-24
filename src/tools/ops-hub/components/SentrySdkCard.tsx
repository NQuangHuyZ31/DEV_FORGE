import React, { useState } from 'react'
import { Button, Collapse, Input, Select, Space, Switch, Tag, Typography, message } from 'antd'
import { BugOutlined, KeyOutlined, SaveOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { saveStoredSentrySdk, sendTestSentryError } from '@/core/services/telemetry/sentryRuntime'
import { opsApi } from '../services/opsApi'
import type { SentryProjectItem } from '../types/ops'

const { Text } = Typography

export interface SentrySdkCardProps {
  initialEnabled: boolean
  initialDsn: string
  projects: SentryProjectItem[]
  onSaved: (enabled: boolean, dsn: string | null) => void
}

function findProjectSlugForDsn(dsn: string, projects: SentryProjectItem[]): string {
  const clean = dsn.trim().replace(/\/+$/, '')
  const projectId = clean.split('/').pop() ?? ''
  return projects.find((p) => p.id === projectId)?.slug ?? ''
}

export const SentrySdkCard: React.FC<SentrySdkCardProps> = ({
  initialEnabled,
  initialDsn,
  projects,
  onSaved,
}) => {
  const { t } = useTranslation()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [dsn, setDsn] = useState(initialDsn)
  const [targetProject, setTargetProject] = useState(() => findProjectSlugForDsn(initialDsn, projects) || projects[0]?.slug || '')
  const [saving, setSaving] = useState(false)
  const [fetchingKey, setFetchingKey] = useState(false)
  const [testing, setTesting] = useState(false)

  const activeDsnProject = findProjectSlugForDsn(dsn, projects)

  const handleFetchDsn = async (slug = targetProject) => {
    if (!slug) { message.warning(t('opsHub.selectProjectForDsn')); return }
    setFetchingKey(true)
    try {
      const keys = await opsApi.sentryKeys(slug)
      if (keys.length === 0) { message.warning(t('opsHub.noDsnFound')); return }
      setDsn(keys[0].dsn)
      message.success(t('opsHub.dsnFetched'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.sentryError'))) } finally { setFetchingKey(false) }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await opsApi.saveSentrySdk(dsn.trim() || null, enabled)
      saveStoredSentrySdk(res.sdk_enabled, res.frontend_dsn)
      onSaved(res.sdk_enabled, res.frontend_dsn)
      message.success(t('opsHub.sdkSaved'))
    } catch (err) { message.error(extractApiErrorMessage(err, t('opsHub.sentryError'))) } finally { setSaving(false) }
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const eventId = await sendTestSentryError()
      message.success(t('opsHub.sdkTestSent', { id: eventId.slice(0, 8) }))
    } catch (err) { message.error(err instanceof Error ? err.message : t('opsHub.sentryError')) } finally { setTesting(false) }
  }

  return (
    <Collapse
      size="small"
      items={[{
        key: 'sdk',
        label: (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="min-w-0 break-words">{t('opsHub.sdkCardTitle')}</span>
            {activeDsnProject && (
              <Tag color="blue" className="!m-0 !whitespace-normal break-words max-w-full">
                {activeDsnProject}
              </Tag>
            )}
          </div>
        ),
        children: (
          <Space orientation="vertical" size="small" className="w-full">
            <Space size="small">
              <Switch size="small" checked={enabled} onChange={setEnabled} />
              <Text className="text-xs">{t('opsHub.sdkEnableLabel')}</Text>
            </Space>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              {projects.length > 0 && (
                <Select
                  size="small"
                  className="w-full sm:w-[200px] shrink-0"
                  value={targetProject || undefined}
                  placeholder={t('opsHub.selectSdkProject')}
                  onChange={(v) => { setTargetProject(v); void handleFetchDsn(v) }}
                  options={projects.map((p) => ({ value: p.slug, label: p.name }))}
                />
              )}
              <Input size="small" className="w-full sm:flex-1" placeholder="https://...@...ingest.sentry.io/..." value={dsn} onChange={(e) => setDsn(e.target.value)} />
              <Button size="small" className="self-start sm:self-auto shrink-0" icon={<KeyOutlined />} loading={fetchingKey} onClick={() => void handleFetchDsn()}>
                {t('opsHub.fetchDsnBtn')}
              </Button>
            </div>
            <Space wrap>
              <Button size="small" type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void handleSave()}>
                {t('opsHub.saveAndActivate')}
              </Button>
              <Button size="small" icon={<BugOutlined />} loading={testing} disabled={!enabled || !dsn.trim()} onClick={() => void handleTest()}>
                {t('opsHub.sendTestErrorBtn')}
              </Button>
            </Space>
          </Space>
        ),
      }]}
    />
  )
}
