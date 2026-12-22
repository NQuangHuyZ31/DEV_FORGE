import React from 'react'
import { Button, Dropdown } from 'antd'
import { FileExcelOutlined, FileTextOutlined, FileWordOutlined, PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { NOTE_TEMPLATES, type NoteTemplateDef } from '../configs/noteTemplates'
import type { NoteType } from '../types/notes'

export interface NewNoteDropdownProps {
  onNewNote: (type?: NoteType) => void
  onNewFromTemplate?: (template: NoteTemplateDef) => void
}

const TYPE_ICON: Record<NoteType, React.ReactNode> = {
  markdown: <FileTextOutlined />,
  document: <FileWordOutlined style={{ color: '#1677ff' }} />,
  sheet: <FileExcelOutlined style={{ color: '#52c41a' }} />,
}

export const NewNoteDropdown: React.FC<NewNoteDropdownProps> = ({ onNewNote, onNewFromTemplate }) => {
  const { t } = useTranslation()

  return (
    <Dropdown
      menu={{
        items: [
          { key: 'markdown', icon: TYPE_ICON.markdown, label: t('notesSheet.newMarkdown'), onClick: () => onNewNote('markdown') },
          { key: 'document', icon: TYPE_ICON.document, label: t('notesDoc.newDoc'), onClick: () => onNewNote('document') },
          { key: 'sheet', icon: TYPE_ICON.sheet, label: t('notesSheet.newSheet'), onClick: () => onNewNote('sheet') },
          ...(onNewFromTemplate
            ? [
                { type: 'divider' as const },
                {
                  key: 'templates',
                  label: t('notesPhase3.templatesMenu'),
                  children: NOTE_TEMPLATES.map((tpl) => ({
                    key: `tpl-${tpl.id}`,
                    icon: TYPE_ICON[tpl.type],
                    label: t(tpl.labelKey),
                    onClick: () => onNewFromTemplate(tpl),
                  })),
                },
              ]
            : []),
        ],
      }}
    >
      <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => onNewNote('markdown')}>
        {t('notesPanel.newNote')}
      </Button>
    </Dropdown>
  )
}
