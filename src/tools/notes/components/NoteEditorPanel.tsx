import React, { useMemo, useState } from 'react'
import { Button, Card, Col, Input, Row, Segmented, Select, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { DownloadOutlined, PushpinOutlined } from '@ant-design/icons'
import { AiAssistButton } from '@/core/components/ai/AiAssistButton'
import { CopyButton } from '@/core/components/common/CopyButton'
import { getNotesAiPresets } from '../configs/docEditorConfig'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { downloadBlob } from '@/core/utils/file'
import type { NoteEditorMode, NoteFolder } from '../types/notes'
import { renderSafeMarkdown } from '../utils/notesStorage'
import { NoteActionButtons } from './NoteActionButtons'

const { Text } = Typography

export interface NoteEditorPanelProps {
  noteId?: string
  title: string
  content: string
  folderId: string
  tagsText: string
  isPinned: boolean
  folders: NoteFolder[]
  onTitleChange: (val: string) => void
  onContentChange: (val: string) => void
  onFolderChange: (val: string) => void
  onTagsTextChange: (val: string) => void
  onPinnedChange: (val: boolean) => void
  onSave: () => void
  onDelete?: () => void
  onDuplicate?: () => void
  isFocusMode?: boolean
  onToggleFocusMode?: () => void
}

export const NoteEditorPanel: React.FC<NoteEditorPanelProps> = (props) => {
  const { t } = useTranslation()
  const [mode, setMode] = useState<NoteEditorMode>('split')
  const previewHtml = useMemo(() => renderSafeMarkdown(props.content), [props.content])

  return (
    <Card
      title={
        <Space wrap>
          <Segmented
            size="small"
            value={mode}
            onChange={(v) => setMode(v as NoteEditorMode)}
            options={[
              { label: t('notesPanel.edit'), value: 'edit' },
              { label: t('notesPanel.split'), value: 'split' },
              { label: t('notesPanel.preview'), value: 'preview' },
            ]}
          />
          <Space size="small">
            <PushpinOutlined />
            <Switch size="small" checked={props.isPinned} onChange={props.onPinnedChange} aria-label="Pin Note" />
          </Space>
        </Space>
      }
      extra={
        <NoteActionButtons
          noteId={props.noteId}
          isFocusMode={props.isFocusMode}
          saveLabel={t('notesPanel.saveNote')}
          onToggleFocusMode={props.onToggleFocusMode}
          onDuplicate={props.onDuplicate}
          onSave={props.onSave}
          onDelete={props.onDelete}
          extraBeforeSave={
            <>
              <AiAssistButton
                title={t('aiAssist.notesTitle')}
                taskRole="fast"
                systemPrompt="You are a concise writing assistant for Markdown notes. Preserve Markdown formatting when rewriting or translating."
                presets={getNotesAiPresets(t, true)}
                buildContextPrompt={(inst) => `Note title: ${props.title}\nContent:\n${props.content}\n\nRequest: ${inst}`}
                applyLabel={t('aiAssist.notesApplyContent')}
                onApply={props.onContentChange}
              />
              <CopyButton text={props.content} size="small" />
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(props.content, `${props.title || 'note'}.md`, 'text/markdown')}>
                {t('notesPanel.exportMd')}
              </Button>
            </>
          }
        />
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <Row gutter={[12, 12]}>
          <Col xs={24} md={12}>
            <Input value={props.title} onChange={(e) => props.onTitleChange(e.target.value)} placeholder={t('notesPanel.titlePlaceholder')} />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              value={props.folderId}
              onChange={props.onFolderChange}
              style={{ width: '100%' }}
              options={props.folders.map((f) => ({ value: f.id, label: f.name }))}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Input value={props.tagsText} onChange={(e) => props.onTagsTextChange(e.target.value)} placeholder={t('notesPanel.tagsPlaceholder')} />
          </Col>
        </Row>

        <Row gutter={[12, 12]}>
          {mode !== 'preview' && (
            <Col xs={24} md={mode === 'split' ? 12 : 24}>
              <CodeEditor
                value={props.content}
                onChange={props.onContentChange}
                language="markdown"
                enableJsonLint={false}
                height="340px"
                placeholder={t('notesPanel.markdownPlaceholder')}
              />
            </Col>
          )}
          {mode !== 'edit' && (
            <Col xs={24} md={mode === 'split' ? 12 : 24}>
              <div
                className="p-3 rounded border border-black/10 dark:border-white/10 min-h-[330px] max-h-[380px] overflow-y-auto prose dark:prose-invert max-w-none text-sm"
                dangerouslySetInnerHTML={{ __html: previewHtml || `<p><em>${t('notesPanel.emptyPreview')}</em></p>` }}
              />
            </Col>
          )}
        </Row>
        <Text type="secondary" className="text-xs">
          {t('notesPanel.markdownHint')}
        </Text>
      </Space>
    </Card>
  )
}
