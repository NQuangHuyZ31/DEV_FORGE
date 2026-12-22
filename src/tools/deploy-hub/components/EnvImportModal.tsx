import React, { useMemo, useRef, useState } from 'react'
import { Button, Checkbox, Input, Modal, Progress, Space, Tag, Typography, message } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { deployApi } from '../services/deployApi'
import type { DeployProvider } from '../types/deploy'
import { parseDotenv } from '../utils/parseDotenv'

const { Text } = Typography

export interface EnvImportModalProps {
  open: boolean
  provider: DeployProvider
  projectId: string
  onClose: () => void
  onImported: () => Promise<void>
}

const TARGET_OPTIONS = [
  { label: 'Production', value: 'production' },
  { label: 'Preview', value: 'preview' },
  { label: 'Development', value: 'development' },
]

export const EnvImportModal: React.FC<EnvImportModalProps> = ({
  open,
  provider,
  projectId,
  onClose,
  onImported,
}) => {
  const { t } = useTranslation()
  const fileRef = useRef<HTMLInputElement>(null)
  const [rawText, setRawText] = useState('')
  const [targets, setTargets] = useState<string[]>(['production', 'preview'])
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)

  const parsed = useMemo(() => parseDotenv(rawText), [rawText])

  const handleFile = async (file: File) => {
    if (file.size > 512 * 1024) {
      message.warning(t('deployHub.envImport.fileTooLarge'))
      return
    }
    setRawText(await file.text())
  }

  const handleImport = async () => {
    if (parsed.length === 0 || targets.length === 0) return
    setImporting(true)
    setProgress(0)
    let okCount = 0
    let failCount = 0

    for (let i = 0; i < parsed.length; i++) {
      const entry = parsed[i]
      try {
        await deployApi.saveEnvVar({
          provider,
          project_id: projectId,
          key: entry.key,
          value: entry.value,
          targets,
        })
        okCount++
      } catch {
        failCount++
      }
      setProgress(Math.round(((i + 1) / parsed.length) * 100))
    }

    setImporting(false)
    if (okCount > 0) message.success(t('deployHub.envImport.successToast', { count: okCount }))
    if (failCount > 0) message.warning(t('deployHub.envImport.partialError', { count: failCount }))
    if (okCount > 0) {
      setRawText('')
      onClose()
      await onImported()
    }
  }

  return (
    <Modal
      open={open}
      title={t('deployHub.envImport.modalTitle')}
      okText={t('deployHub.envImport.submitBtn', { count: parsed.length })}
      okButtonProps={{ disabled: parsed.length === 0 || targets.length === 0 }}
      confirmLoading={importing}
      onCancel={onClose}
      onOk={() => void handleImport()}
      destroyOnHidden
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <input
            ref={fileRef}
            type="file"
            accept=".env,.txt,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
              e.target.value = ''
            }}
          />
          <Button size="small" icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>
            {t('deployHub.envImport.chooseFileBtn')}
          </Button>
          <Text type="secondary" className="text-xs">
            {t('deployHub.envImport.parsedCount', { count: parsed.length })}
          </Text>
        </div>

        <Input.TextArea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={'VITE_API_URL=https://api.example.com\nNODE_ENV=production'}
          className="monospace-editor"
        />

        <div>
          <Text className="text-xs block mb-1">{t('deployHub.colTarget')}</Text>
          <Checkbox.Group options={TARGET_OPTIONS} value={targets} onChange={(v) => setTargets(v as string[])} />
        </div>

        {parsed.length > 0 && (
          <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1 p-2 rounded border border-black/10 dark:border-white/10">
            {parsed.map((item) => (
              <Tag key={item.key} color="blue" className="!m-0 font-mono text-xs">{item.key}=••••</Tag>
            ))}
          </div>
        )}

        {importing && <Progress percent={progress} status="active" />}
      </Space>
    </Modal>
  )
}
