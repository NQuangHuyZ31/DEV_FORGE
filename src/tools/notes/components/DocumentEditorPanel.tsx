import React, { useEffect, useRef, useState } from 'react'
import { Card, Input, Select, Space, Switch, Tag, message } from 'antd'
import { PushpinOutlined } from '@ant-design/icons'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import TipTapImage from '@tiptap/extension-image'
import { useTranslation } from 'react-i18next'
import type { NoteFolder } from '../types/notes'
import { exportDocumentToHtml, importDocxFile, sanitizeDocumentHtml } from '../utils/docxIo'
import { DocImageModal } from './DocImageModal'
import { DocToolbar } from './DocToolbar'
import { NoteActionButtons } from './NoteActionButtons'

const EDITOR_CLASS =
  'prose dark:prose-invert max-w-none min-h-[380px] p-4 outline-none focus:outline-none text-sm leading-relaxed ' +
  '[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:my-2.5 ' +
  '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:my-2 [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 ' +
  '[&_img]:max-w-full [&_img]:h-auto [&_img]:rounded [&_img]:my-2 ' +
  '[&_blockquote]:border-l-4 [&_blockquote]:border-blue-500/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:opacity-85 ' +
  '[&_pre]:rounded [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:overflow-x-auto ' +
  '[&_table]:border-collapse [&_table]:w-full [&_td]:border [&_td]:border-black/15 [&_td]:dark:border-white/15 [&_td]:p-1.5 ' +
  '[&_th]:border [&_th]:border-black/15 [&_th]:dark:border-white/15 [&_th]:p-1.5 [&_th]:font-semibold'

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
    extensions: [
      StarterKit,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TipTapImage.configure({ allowBase64: true }),
    ],
    content: props.content || '<p></p>',
    editorProps: { attributes: { class: EDITOR_CLASS } },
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
