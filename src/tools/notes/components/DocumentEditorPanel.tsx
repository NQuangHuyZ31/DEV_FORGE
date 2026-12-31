import React, { useEffect, useRef, useState } from 'react'
import { Card, Input, Select, Space, Switch, Tag, message } from 'antd'
import { PushpinOutlined } from '@ant-design/icons'
import { EditorContent, useEditor } from '@tiptap/react'
import { useTranslation } from 'react-i18next'
import { AiAssistButton } from '@/core/components/ai/AiAssistButton'
import { DOC_EDITOR_CLASS, createDocEditorExtensions, getNotesAiPresets } from '../configs/docEditorConfig'
import type { NoteFolder } from '../types/notes'
import { exportDocumentToHtml, importDocxFile, sanitizeDocumentHtml, stripHtmlPreview } from '../utils/docxIo'
import { DocImageModal } from './DocImageModal'
import { DocToolbar } from './DocToolbar'
import { NoteActionButtons } from './NoteActionButtons'

export interface DocumentEditorPanelProps {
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

export const DocumentEditorPanel: React.FC<DocumentEditorPanelProps> = (props) => {
  const { t } = useTranslation()
  const [importing, setImporting] = useState(false)
  const [imageModalOpen, setImageModalOpen] = useState(false)
  const lastNoteIdRef = useRef<string | undefined>(props.noteId)

  const editor = useEditor({
    extensions: createDocEditorExtensions(),
    content: props.content || '<p></p>',
    editorProps: { attributes: { class: DOC_EDITOR_CLASS } },
    onUpdate: ({ editor: ed }) => props.onContentChange(ed.getHTML()),
  })

  useEffect(() => {
    if (!editor || lastNoteIdRef.current === props.noteId) return
    lastNoteIdRef.current = props.noteId
    editor.commands.setContent(sanitizeDocumentHtml(props.content || '<p></p>'), { emitUpdate: false })
  }, [editor, props.noteId, props.content])

  const handleImportDocx = async (file: File) => {
    setImporting(true)
    try {
      const html = await importDocxFile(file)
      editor?.commands.setContent(html)
      props.onContentChange(html)
      if (!props.title || props.title === 'New Document') props.onTitleChange(file.name.replace(/\.[^.]+$/, ''))
      message.success(t('notesDoc.importSuccess'))
    } catch {
      message.error(t('notesDoc.importError'))
    } finally {
      setImporting(false)
    }
  }

  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <Tag color="blue" className="!m-0">{t('notesDoc.docBadge')}</Tag>
          <Input
            size="small"
            value={props.title}
            onChange={(e) => props.onTitleChange(e.target.value)}
            className="w-48 sm:w-64 font-semibold"
          />
        </Space>
      }
      extra={
        <NoteActionButtons
          noteId={props.noteId}
          isFocusMode={props.isFocusMode}
          onToggleFocusMode={props.onToggleFocusMode}
          onDuplicate={props.onDuplicate}
          onSave={props.onSave}
          onDelete={props.onDelete}
        />
      }
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="small"
            value={props.folderId}
            onChange={props.onFolderChange}
            style={{ width: 150 }}
            options={props.folders.map((f) => ({ value: f.id, label: f.name }))}
          />
          <Input
            size="small"
            value={props.tagsText}
            onChange={(e) => props.onTagsTextChange(e.target.value)}
            placeholder={t('notesPanel.tagsPlaceholder')}
            className="w-40"
          />
          <Space size={4}>
            <PushpinOutlined />
            <Switch size="small" checked={props.isPinned} onChange={props.onPinnedChange} />
          </Space>
          <AiAssistButton
            title={t('aiAssist.notesTitle')}
            taskRole="fast"
            systemPrompt="You are a concise writing assistant. Return clean plain text or simple HTML paragraphs."
            presets={getNotesAiPresets(t)}
            buildContextPrompt={(inst) => `Title: ${props.title}\nDocument text:\n${stripHtmlPreview(props.content)}\n\nRequest: ${inst}`}
            applyLabel={t('aiAssist.notesApplyContent')}
            onApply={(raw) => {
              const html = sanitizeDocumentHtml(
                raw.includes('<p') ? raw : raw.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`).join(''),
              )
              editor?.commands.setContent(html)
              props.onContentChange(html)
            }}
          />
        </div>

        <DocToolbar
          editor={editor}
          importing={importing}
          onImportDocx={(file) => void handleImportDocx(file)}
          onExportHtml={() => exportDocumentToHtml(props.content || '', props.title || 'document')}
          onOpenImageModal={() => setImageModalOpen(true)}
        />

        <div className="rounded border border-black/15 dark:border-white/15 bg-white dark:bg-slate-950/60 overflow-auto max-h-[520px]">
          <EditorContent editor={editor} />
        </div>
      </Space>

      <DocImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onInsert={(src, alt) => editor?.chain().focus().setImage({ src, alt }).run()}
      />
    </Card>
  )
}
