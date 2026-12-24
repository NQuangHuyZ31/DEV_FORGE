import React, { useState } from 'react'
import { Alert, Button, Card, Collapse, Input, Select, Space, Tag, Typography, message } from 'antd'
import { SendOutlined, SettingOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { useAppSelector } from '@/core/store/hooks'
import { AI_PROMPT_PRESETS } from '../configs/aiConfig'
import { aiApi } from '../services/aiApi'
import { selectAiHub } from '../store/aiSlice'
import type { AiCompletionResult } from '../types/ai'

const { Text } = Typography
const { TextArea } = Input

export const AiPlaygroundPanel: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { connections } = useAppSelector(selectAiHub)
  const activeConns = connections.filter((c) => c.is_active)

  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [prompt, setPrompt] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<AiCompletionResult | null>(null)

  const handleRun = async () => {
    if (!prompt.trim()) return
    setRunning(true)
    try {
      const res = await aiApi.complete(prompt.trim(), systemPrompt.trim() || undefined, selectedId)
      setResult(res)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('aiHub.actionError')))
    } finally { setRunning(false) }
  }

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      {activeConns.length === 0 && (
        <Alert
          type="warning"
          showIcon
          title={t('aiHub.noConnections')}
          action={<Button size="small" type="primary" icon={<SettingOutlined />} onClick={() => void navigate('/ai-hub/settings')}>{t('aiHub.goToSettings')}</Button>}
        />
      )}

      <Card size="small" title={t('aiHub.playgroundTitle')}>
        <Space orientation="vertical" size="small" className="w-full">
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              allowClear
              className="w-full sm:w-72"
              placeholder={t('aiHub.useDefaultAi')}
              value={selectedId}
              onChange={setSelectedId}
              options={activeConns.map((c) => ({
                value: c.id,
                label: `${c.label} (${c.model})${c.is_default ? ' ★' : ''}`,
              }))}
            />
            <Select
              className="w-full sm:w-56"
              placeholder={t('aiHub.presetPlaceholder')}
              value={undefined}
              onChange={(key) => {
                const found = AI_PROMPT_PRESETS.find((p) => p.key === key)
                if (found) { setSystemPrompt(found.systemPrompt); setPrompt(found.prompt) }
              }}
              options={AI_PROMPT_PRESETS.map((p) => ({ value: p.key, label: t(p.labelKey) }))}
            />
          </div>

          <Collapse size="small" items={[{
            key: 'sys',
            label: t('aiHub.systemPromptLabel'),
            children: <TextArea rows={2} value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} placeholder={t('aiHub.systemPromptPlaceholder')} />,
          }]} />

          <TextArea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t('aiHub.promptPlaceholder')} />

          <Button type="primary" icon={<SendOutlined />} loading={running} disabled={!prompt.trim() || activeConns.length === 0} onClick={() => void handleRun()}>
            {t('aiHub.sendPromptBtn')}
          </Button>
        </Space>
      </Card>

      {result && (
        <Card
          size="small"
          title={
            <Space size={6} wrap>
              <span>{t('aiHub.responseTitle')}</span>
              <Tag color="purple" className="!m-0">{result.provider}</Tag>
              <Tag color="blue" className="!m-0 font-mono text-xs">{result.model}</Tag>
              <Text type="secondary" className="text-xs">{result.latency_ms}ms</Text>
            </Space>
          }
          extra={<CopyButton text={result.content} />}
        >
          <CodeEditor value={result.content} readOnly language="markdown" height="280px" />
        </Card>
      )}
    </Space>
  )
}
