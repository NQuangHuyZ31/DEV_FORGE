import React, { useRef } from 'react'
import { Button, ColorPicker, Divider, Dropdown, Select, Tooltip } from 'antd'
import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  BoldOutlined,
  ClearOutlined,
  CodeOutlined,
  DownloadOutlined,
  FontColorsOutlined,
  HighlightOutlined,
  ItalicOutlined,
  OrderedListOutlined,
  PictureOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  TableOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import type { Editor } from '@tiptap/react'
import { useTranslation } from 'react-i18next'

export interface DocToolbarProps {
  editor: Editor | null
  importing: boolean
  onImportDocx: (file: File) => void
  onExportHtml: () => void
  onOpenImageModal: () => void
}

export const DocToolbar: React.FC<DocToolbarProps> = ({
  editor,
  importing,
  onImportDocx,
  onExportHtml,
  onOpenImageModal,
}) => {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    <div className="flex flex-wrap items-center gap-1 p-2 rounded border border-black/10 dark:border-white/10">
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onImportDocx(file)
          e.target.value = ''
        }}
      />
      <Button size="small" icon={<UploadOutlined />} loading={importing} onClick={() => fileInputRef.current?.click()}>
        {t('notesDoc.importDocx')}
      </Button>
      <Button size="small" icon={<DownloadOutlined />} onClick={onExportHtml}>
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
      <Tooltip title={t('notesDoc.textColor')}>
        <ColorPicker
          size="small"
          value={(editor?.getAttributes('textStyle').color as string | undefined) ?? '#111827'}
          onChangeComplete={(c) => editor?.chain().focus().setColor(c.toHexString()).run()}
        >
          <Button size="small" icon={<FontColorsOutlined />} />
        </ColorPicker>
      </Tooltip>
      <Tooltip title={t('notesDoc.highlightColor')}>
        <ColorPicker
          size="small"
          value={(editor?.getAttributes('highlight').color as string | undefined) ?? '#fef08a'}
          onChangeComplete={(c) => editor?.chain().focus().setHighlight({ color: c.toHexString() }).run()}
        >
          <Button size="small" type={editor?.isActive('highlight') ? 'primary' : 'default'} icon={<HighlightOutlined />} />
        </ColorPicker>
      </Tooltip>
      <Divider type="vertical" />
      <Button size="small" type={editor?.isActive({ textAlign: 'left' }) ? 'primary' : 'default'} icon={<AlignLeftOutlined />} onClick={() => editor?.chain().focus().setTextAlign('left').run()} />
      <Button size="small" type={editor?.isActive({ textAlign: 'center' }) ? 'primary' : 'default'} icon={<AlignCenterOutlined />} onClick={() => editor?.chain().focus().setTextAlign('center').run()} />
      <Button size="small" type={editor?.isActive({ textAlign: 'right' }) ? 'primary' : 'default'} icon={<AlignRightOutlined />} onClick={() => editor?.chain().focus().setTextAlign('right').run()} />
      <Divider type="vertical" />
      <Button size="small" type={editor?.isActive('bulletList') ? 'primary' : 'default'} icon={<UnorderedListOutlined />} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
      <Button size="small" type={editor?.isActive('orderedList') ? 'primary' : 'default'} icon={<OrderedListOutlined />} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
      <Dropdown
        menu={{
          items: [
            { key: 'insert', label: t('notesDoc.insertTable'), onClick: () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
            { key: 'addRow', label: t('notesDoc.addRow'), disabled: !editor?.isActive('table'), onClick: () => editor?.chain().focus().addRowAfter().run() },
            { key: 'addCol', label: t('notesDoc.addColumn'), disabled: !editor?.isActive('table'), onClick: () => editor?.chain().focus().addColumnAfter().run() },
            { key: 'delTable', label: t('notesDoc.deleteTable'), danger: true, disabled: !editor?.isActive('table'), onClick: () => editor?.chain().focus().deleteTable().run() },
          ],
        }}
      >
        <Tooltip title={t('notesDoc.tableMenu')}>
          <Button size="small" type={editor?.isActive('table') ? 'primary' : 'default'} icon={<TableOutlined />} />
        </Tooltip>
      </Dropdown>
      <Tooltip title={t('notesDoc.insertImage')}>
        <Button size="small" icon={<PictureOutlined />} onClick={onOpenImageModal} />
      </Tooltip>
      <Tooltip title={t('notesDoc.clearFormat')}>
        <Button size="small" icon={<ClearOutlined />} onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()} />
      </Tooltip>
    </div>
  )
}
