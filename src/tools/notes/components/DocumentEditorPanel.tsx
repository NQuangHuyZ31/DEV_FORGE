import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, Divider, Input, Select, Space, Switch, Tag, Tooltip, message } from 'antd'
import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  BoldOutlined,
  ClearOutlined,
  CodeOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ItalicOutlined,
  OrderedListOutlined,
  PushpinOutlined,
  RedoOutlined,
  SaveOutlined,
  StrikethroughOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import { useTranslation } from 'react-i18next'
import type { NoteFolder } from '../types/notes'
import { exportDocumentToHtml, importDocxFile, sanitizeDocumentHtml } from '../utils/docxIo'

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
}

export const DocumentEditorPanel: React.FC<DocumentEditorPanelProps> = (props) => {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const lastNoteIdRef = useRef<string | undefined>(props.noteId)

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: props.content || '<p></p>',
    editorProps: {
      attributes: {
        class:
          'prose dark:prose-invert max-w-none min-h-[380px] p-4 outline-none focus:outline-none text-sm leading-relaxed ' +
          '[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-3 ' +
          '[&_h2]:text-xl [&_h2]:font-semibold [&_h2]:my-2.5 ' +
          '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:my-2 ' +
          '[&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 ' +
          '[&_blockquote]:border-l-4 [&_blockquote]:border-blue-500/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:opacity-85 ' +
          '[&_pre]:rounded [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:overflow-x-auto ' +
          '[&_table]:border-collapse [&_table]:w-full [&_td]:border [&_td]:border-black/15 [&_td]:dark:border-white/15 [&_td]:p-1.5 ' +
          '[&_th]:border [&_th]:border-black/15 [&_th]:dark:border-white/15 [&_th]:p-1.5 [&_th]:font-semibold',
      },
    },
    onUpdate: ({ editor: ed }) => {
      props.onContentChange(ed.getHTML())
    },
  })

  // Sync editor when switching notes
  useEffect(() => {
    if (!editor) return
    if (lastNoteIdRef.current !== props.noteId) {
      lastNoteIdRef.current = props.noteId
      editor.commands.setContent(sanitizeDocumentHtml(props.content || '<p></p>'), { emitUpdate: false })
    }
  }, [editor, props.noteId, props.content])

  const handleImportDocx = async (file: File) => {
    setImporting(true)
    try {
      const html = await importDocxFile(file)
      editor?.commands.setContent(html)
      props.onContentChange(html)
      if (!props.title || props.title === 'New Document') {
        props.onTitleChange(file.name.replace(/\.[^.]+$/, ''))
      }
      message.success(t('notesDoc.importSuccess'))
    } catch {
      message.error(t('notesDoc.importError'))
    } finally {
      setImporting(false)
    }
  }

  const activeHeading = editor?.isActive('heading', { level: 1 })
    ? 'h1'
    : editor?.isActive('heading', { level: 2 })
      ? 'h2'
      : editor?.isActive('heading', { level: 3 })
        ? 'h3'
        : 'p'

  const setHeading = (val: string) => {
    if (!editor) return
    const chain = editor.chain().focus()
    if (val === 'p') chain.setParagraph().run()
    else chain.toggleHeading({ level: Number(val.slice(1)) as 1 | 2 | 3 }).run()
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
        <Space size="small" wrap>
          <Button size="small" type="primary" icon={<SaveOutlined />} onClick={props.onSave}>
            {t('common.save')}
          </Button>
          {props.onDelete && (
            <Button size="small" danger icon={<DeleteOutlined />} onClick={props.onDelete} />
          )}
        </Space>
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

        <div className="flex flex-wrap items-center gap-1 p-2 rounded border border-black/10 dark:border-white/10">
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleImportDocx(file)
              e.target.value = ''
            }}
          />
          <Button size="small" icon={<UploadOutlined />} loading={importing} onClick={() => fileInputRef.current?.click()}>
            {t('notesDoc.importDocx')}
          </Button>
          <Button
            size="small"
            icon={<DownloadOutlined />}
            onClick={() => exportDocumentToHtml(props.content || '', props.title || 'document')}
          >
            .html
          </Button>
          <Divider type="vertical" />
          <Tooltip title="Undo">
            <Button size="small" icon={<UndoOutlined />} onClick={() => editor?.chain().focus().undo().run()} disabled={!editor?.can().undo()} />
          </Tooltip>
          <Tooltip title="Redo">
            <Button size="small" icon={<RedoOutlined />} onClick={() => editor?.chain().focus().redo().run()} disabled={!editor?.can().redo()} />
          </Tooltip>
          <Select
            size="small"
            value={activeHeading}
            onChange={setHeading}
            style={{ width: 105 }}
            options={[
              { value: 'p', label: t('notesDoc.paragraph') },
              { value: 'h1', label: 'Heading 1' },
              { value: 'h2', label: 'Heading 2' },
              { value: 'h3', label: 'Heading 3' },
            ]}
          />
          <Button size="small" type={editor?.isActive('bold') ? 'primary' : 'default'} icon={<BoldOutlined />} onClick={() => editor?.chain().focus().toggleBold().run()} />
          <Button size="small" type={editor?.isActive('italic') ? 'primary' : 'default'} icon={<ItalicOutlined />} onClick={() => editor?.chain().focus().toggleItalic().run()} />
          <Button size="small" type={editor?.isActive('underline') ? 'primary' : 'default'} icon={<UnderlineOutlined />} onClick={() => editor?.chain().focus().toggleUnderline().run()} />
          <Button size="small" type={editor?.isActive('strike') ? 'primary' : 'default'} icon={<StrikethroughOutlined />} onClick={() => editor?.chain().focus().toggleStrike().run()} />
          <Button size="small" type={editor?.isActive('code') ? 'primary' : 'default'} icon={<CodeOutlined />} onClick={() => editor?.chain().focus().toggleCode().run()} />
          <Divider type="vertical" />
          <Button size="small" type={editor?.isActive({ textAlign: 'left' }) ? 'primary' : 'default'} icon={<AlignLeftOutlined />} onClick={() => editor?.chain().focus().setTextAlign('left').run()} />
          <Button size="small" type={editor?.isActive({ textAlign: 'center' }) ? 'primary' : 'default'} icon={<AlignCenterOutlined />} onClick={() => editor?.chain().focus().setTextAlign('center').run()} />
          <Button size="small" type={editor?.isActive({ textAlign: 'right' }) ? 'primary' : 'default'} icon={<AlignRightOutlined />} onClick={() => editor?.chain().focus().setTextAlign('right').run()} />
          <Divider type="vertical" />
          <Button size="small" type={editor?.isActive('bulletList') ? 'primary' : 'default'} icon={<UnorderedListOutlined />} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
          <Button size="small" type={editor?.isActive('orderedList') ? 'primary' : 'default'} icon={<OrderedListOutlined />} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
          <Tooltip title={t('notesDoc.clearFormat')}>
            <Button size="small" icon={<ClearOutlined />} onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()} />
          </Tooltip>
        </div>

        <div className="rounded border border-black/15 dark:border-white/15 bg-white dark:bg-slate-950/60 overflow-auto max-h-[520px]">
          <EditorContent editor={editor} />
        </div>
      </Space>
    </Card>
  )
}
