import React, { useState } from 'react'
import { Button, Input, Modal, Space, Tag } from 'antd'
import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { SheetTabData } from '../types/notes'

interface SheetTabsBarProps {
  sheets: SheetTabData[]
  activeSheetId: string
  onSelect: (id: string) => void
  onAdd: () => void
  onRename: (id: string, name: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export const SheetTabsBar: React.FC<SheetTabsBarProps> = ({
  sheets,
  activeSheetId,
  onSelect,
  onAdd,
  onRename,
  onDuplicate,
  onDelete,
}) => {
  const { t } = useTranslation()
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')

  const openRename = (sheet: SheetTabData) => {
    setRenamingId(sheet.id)
    setNameDraft(sheet.name)
  }

  const confirmRename = () => {
    if (renamingId && nameDraft.trim()) {
      onRename(renamingId, nameDraft.trim())
    }
    setRenamingId(null)
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10 dark:border-white/10">
      <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
        {sheets.map((sheet) => {
          const active = sheet.id === activeSheetId
          return (
            <Tag
              key={sheet.id}
              color={active ? 'blue' : 'default'}
              onClick={() => onSelect(sheet.id)}
              onDoubleClick={() => openRename(sheet)}
              className="!m-0 cursor-pointer select-none px-2.5 py-0.5 flex items-center gap-1.5"
            >
              <span>{sheet.name}</span>
              {active && (
                <Space size={2} onClick={(e) => e.stopPropagation()}>
                  <EditOutlined className="text-[11px] hover:text-blue-400" onClick={() => openRename(sheet)} />
                  <CopyOutlined className="text-[11px] hover:text-blue-400" onClick={() => onDuplicate(sheet.id)} />
                  {sheets.length > 1 && (
                    <DeleteOutlined className="text-[11px] hover:text-red-400" onClick={() => onDelete(sheet.id)} />
                  )}
                </Space>
              )}
            </Tag>
          )
        })}
        <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={onAdd}>
          {t('notesSheet.addSheet')}
        </Button>
      </div>

      <Modal
        open={renamingId !== null}
        title={t('notesSheet.renameSheetTitle')}
        onOk={confirmRename}
        onCancel={() => setRenamingId(null)}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        destroyOnHidden
      >
        <Input
          autoFocus
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onPressEnter={confirmRename}
          maxLength={31}
        />
      </Modal>
    </div>
  )
}
