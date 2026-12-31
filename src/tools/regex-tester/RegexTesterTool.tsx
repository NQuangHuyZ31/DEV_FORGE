import React, { useState } from 'react'
import { Button, Tag } from 'antd'
import { BookOutlined, BuildOutlined, ClearOutlined, SaveOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AiAssistButton } from '@/core/components/ai/AiAssistButton'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { extractCodeBlock } from '@/core/hooks/useAiAssist'
import { RegexBuilderModal } from './components/RegexBuilderModal'
import { RegexCheatSheetModal } from './components/RegexCheatSheetModal'
import { RegexExplainPanel } from './components/RegexExplainPanel'
import { RegexPatternBar } from './components/RegexPatternBar'
import { RegexPresetModal } from './components/RegexPresetModal'
import { RegexPresetsPanel } from './components/RegexPresetsPanel'
import { RegexTesterPanel } from './components/RegexTesterPanel'
import type { RegexPreset } from './configs/regexPresets'
import { useRegexTester } from './hooks/useRegexTester'

type RegexSubView = 'tester' | 'explain' | 'presets'
function resolveSubView(pathname: string): RegexSubView {
  if (pathname.endsWith('/explain')) return 'explain'
  if (pathname.endsWith('/presets')) return 'presets'
  return 'tester'
}

const VIEW_LABELS: Record<RegexSubView, string> = {
  tester: 'Tester & Replace',
  explain: 'Explain & Codegen',
  presets: 'Presets & Builder',
}

export const RegexTesterTool: React.FC = () => {
  const rx = useRegexTester()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const activeView = resolveSubView(pathname)
  const [presetModalOpen, setPresetModalOpen] = useState(false)
  const [editingPreset, setEditingPreset] = useState<Partial<RegexPreset> | undefined>(undefined)

  const openSaveCurrentModal = () => {
    setEditingPreset({ pattern: rx.pattern, flags: rx.activeFlags, sampleText: rx.testString, category: 'custom' })
    setPresetModalOpen(true)
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.regex-tester.title')}
        description={t('toolMeta.regex-tester.desc')}
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{t(`submenus.regex-tester.${activeView}`, { defaultValue: VIEW_LABELS[activeView] })}</Tag>
            <AiAssistButton
              buttonSize="middle"
              title={t('aiAssist.regexTitle')}
              taskRole="coding"
              systemPrompt="You are a JavaScript Regular Expression expert. When generating or fixing a regex, put ONLY the raw regex pattern inside a ```regex code block, followed by a brief explanation."
              presets={[
                { key: 'gen', label: t('aiAssist.regexPresetGenerate'), prompt: 'Create a regex pattern for:' },
                { key: 'explain', label: t('aiAssist.regexPresetExplain'), prompt: 'Explain the current regex pattern token by token.' },
                { key: 'fix', label: t('aiAssist.regexPresetFix'), prompt: 'Check and fix any issues in the current regex against the test string.' },
              ]}
              buildContextPrompt={(inst) =>
                `Current pattern: /${rx.pattern}/${rx.activeFlags}\nSample test string:\n${rx.testString.slice(0, 600)}\n\nRequest: ${inst}`
              }
              transformApply={(raw) => extractCodeBlock(raw).replace(/^\/([\s\S]+)\/[gimsuyd]*$/, '$1').trim()}
              applyLabel={t('aiAssist.regexApplyPattern')}
              onApply={rx.setPattern}
            />
            <Button icon={<SaveOutlined />} onClick={openSaveCurrentModal}>Save Preset</Button>
            <Button icon={<BookOutlined />} onClick={() => rx.setCheatSheetOpen(true)}>Cheat Sheet</Button>
            <Button icon={<BuildOutlined />} type="dashed" onClick={() => rx.setBuilderModalOpen(true)}>Quick Builder</Button>
            <Button icon={<ClearOutlined />} danger onClick={rx.handleClear}>{t('common.clear')}</Button>
          </>
        }
      />

      {activeView !== 'presets' && (
        <RegexPatternBar
          pattern={rx.pattern} onPatternChange={rx.setPattern}
          flagG={rx.flagG} onFlagGChange={rx.setFlagG} flagI={rx.flagI} onFlagIChange={rx.setFlagI}
          flagM={rx.flagM} onFlagMChange={rx.setFlagM} flagS={rx.flagS} onFlagSChange={rx.setFlagS}
          flagU={rx.flagU} onFlagUChange={rx.setFlagU} activeFlags={rx.activeFlags}
          isValid={rx.executionResult.isValid} error={rx.executionResult.error}
        />
      )}

      {activeView === 'tester' && (
        <RegexTesterPanel
          pattern={rx.pattern} testString={rx.testString} onTestStringChange={rx.setTestString}
          replacePattern={rx.replacePattern} onReplacePatternChange={rx.setReplacePattern}
          batchInput={rx.batchInput} onBatchInputChange={rx.setBatchInput}
          executionResult={rx.executionResult} splitParts={rx.splitParts} batchResults={rx.batchResults}
        />
      )}

      {activeView === 'explain' && (
        <RegexExplainPanel pattern={rx.pattern} flags={rx.activeFlags} testString={rx.testString} />
      )}

      {activeView === 'presets' && (
        <RegexPresetsPanel
          presets={rx.allPresets}
          syncMode={rx.syncMode}
          onApplyPreset={(presetId) => { rx.handleSelectPreset(presetId); navigate('/regex-tester') }}
          onOpenBuilder={() => rx.setBuilderModalOpen(true)}
          onCreatePreset={openSaveCurrentModal}
          onEditPreset={(preset) => { setEditingPreset(preset); setPresetModalOpen(true) }}
          onDeletePreset={rx.deleteCustomPreset}
        />
      )}

      <RegexBuilderModal
        open={rx.builderModalOpen}
        onCancel={() => rx.setBuilderModalOpen(false)}
        onApply={(generated, mode) => { rx.setPattern(mode === 'append' ? `${rx.pattern}${generated}` : generated); rx.setBuilderModalOpen(false) }}
      />
      <RegexPresetModal
        key={editingPreset?.id ?? (presetModalOpen ? 'new' : 'closed')}
        open={presetModalOpen}
        initialPreset={editingPreset}
        onCancel={() => setPresetModalOpen(false)}
        onSave={(payload) => { rx.saveCustomPreset(payload); setPresetModalOpen(false) }}
      />
      <RegexCheatSheetModal open={rx.cheatSheetOpen} onCancel={() => rx.setCheatSheetOpen(false)} />
    </div>
  )
}
