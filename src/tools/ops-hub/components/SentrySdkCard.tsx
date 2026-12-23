import React, { useState } from 'react'
import { Button, Collapse, Input, Space, Switch, Typography, message } from 'antd'
import { BugOutlined, KeyOutlined, SaveOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { saveStoredSentrySdk, sendTestSentryError } from '@/core/services/telemetry/sentryRuntime'
import { opsApi } from '../services/opsApi'

const { Text } = Typography

export interface SentrySdkCardProps {
  initialEnabled: boolean
  initialDsn: string
  selectedProject: string
  onSaved: (enabled: boolean, dsn: string | null) => void
}

export const SentrySdkCard: React.FC<SentrySdkCardProps> = ({
  initialEnabled,
  initialDsn,
  selectedProject,
  onSaved,
}) => {
  const { t } = useTranslation()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [dsn, setDsn] = useState(initialDsn)
  const [saving, setSaving] = useState(false)
  const [fetchingKey, setFetchingKey] = useState(false)
  const [testing, setTesting] = useState(false)

  const handleFetchDsn = async () => {
    if (!selectedProject) { message.warning(t('opsHub.selectProjectForDsn')); return }
    setFetchingKey(true)
    try {
      const keys = await opsApi.sentryKeys(selectedProject)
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
        label: t('opsHub.sdkCardTitle'),
        children: (
          <Space orientation="vertical" size="small" className="w-full">
            <Space size="small">
              <Switch size="small" checked={enabled} onChange={setEnabled} />
              <Text className="text-xs">{t('opsHub.sdkEnableLabel')}</Text>
            </Space>
            <Space.Compact className="w-full">
              <Input size="small" placeholder="https://...@...ingest.sentry.io/..." value={dsn} onChange={(e) => setDsn(e.target.value)} />
              <Button size="small" icon={<KeyOutlined />} loading={fetchingKey} onClick={() => void handleFetchDsn()}>
                {selectedProject ? `${t('opsHub.fetchDsnBtn')} (${selectedProject})` : t('opsHub.fetchDsnBtn')}
              </Button>
            </Space.Compact>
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
