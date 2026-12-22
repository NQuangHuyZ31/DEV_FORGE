import React from 'react'
import { Button, Card, Empty, Input, Space, Tag, Tooltip, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyOutlined, FileExcelOutlined, FileTextOutlined, FileWordOutlined, PushpinFilled, SearchOutlined } from '@ant-design/icons'
import type { NoteTemplateDef } from '../configs/noteTemplates'
import type { NoteItem, NoteType } from '../types/notes'
import { stripHtmlPreview } from '../utils/docxIo'
import { NewNoteDropdown } from './NewNoteDropdown'

const { Text } = Typography

export interface NoteListPanelProps {
  notes: NoteItem[]
  selectedNoteId: string | null
  search: string
  onSearchChange: (val: string) => void
  onSelectNote: (note: NoteItem) => void
  onNewNote: (type?: NoteType) => void
  onNewFromTemplate?: (template: NoteTemplateDef) => void
  onDuplicateNote?: (note: NoteItem) => void
}

export const NoteListPanel: React.FC<NoteListPanelProps> = ({
  notes,
  selectedNoteId,
  search,
  onSearchChange,
  onSelectNote,
  onNewNote,
  onNewFromTemplate,
  onDuplicateNote,
}) => {
  const { t } = useTranslation()
  return (
    <Card
      size="small"
      title={<Text strong>{t('notesPanel.notesCount', { count: notes.length })}</Text>}
      extra={<NewNoteDropdown onNewNote={onNewNote} onNewFromTemplate={onNewFromTemplate} />}
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="small">
        <Input
          size="small"
          allowClear
          prefix={<SearchOutlined />}
          placeholder={t('notesPanel.searchNotes')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        {notes.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('notesPanel.noNotes')} />
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[360px] overflow-y-auto pr-1">
            {notes.map((note) => {
              const active = note.id === selectedNoteId
              const isSheet = note.type === 'sheet'
              const isDoc = note.type === 'document'
              return (
                <div
                  key={note.id}
                  onClick={() => onSelectNote(note)}
                  className={`p-2 rounded cursor-pointer border ${
                    active ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Space size={4} className="min-w-0">
                      {isSheet ? (
                        <FileExcelOutlined style={{ color: '#52c41a' }} />
                      ) : isDoc ? (
                        <FileWordOutlined style={{ color: '#1677ff' }} />
                      ) : (
                        <FileTextOutlined className="opacity-60" />
                      )}
                      <Text strong className="truncate">{note.title}</Text>
                    </Space>
                    <Space size={4}>
                      {note.isPinned && <PushpinFilled style={{ color: '#faad14' }} />}
                      {onDuplicateNote && (
                        <Tooltip title={t('notesPhase3.duplicate')}>
                          <Button
                            type="text"
                            size="small"
                            icon={<CopyOutlined />}
                            aria-label={t('notesPhase3.duplicate')}
                            onClick={(e) => {
                              e.stopPropagation()
                              onDuplicateNote(note)
                            }}
                          />
                        </Tooltip>
                      )}
                    </Space>
                  </div>
                  <div className="text-xs opacity-65 truncate mt-0.5">
                    {isSheet
                      ? t('notesSheet.sheetPreview')
                      : isDoc
                        ? (stripHtmlPreview(note.content) || t('notesDoc.docPreview'))
                        : (note.content || t('notesPanel.empty'))}
                  </div>
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {note.tags.slice(0, 3).map((tag) => (
                        <Tag key={tag} className="!m-0 !text-[11px]">{tag}</Tag>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Space>
    </Card>
  )
}
