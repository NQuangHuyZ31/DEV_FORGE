import React from 'react'
import { Button, Space, Tooltip } from 'antd'
import {
  CopyOutlined,
  DeleteOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

export interface NoteActionButtonsProps {
  noteId?: string
  isFocusMode?: boolean
  saveLabel?: string
  onToggleFocusMode?: () => void
  onDuplicate?: () => void
  onSave: () => void
  onDelete?: () => void
  extraBeforeSave?: React.ReactNode
}

export const NoteActionButtons: React.FC<NoteActionButtonsProps> = ({
  noteId,
  isFocusMode,
  saveLabel,
  onToggleFocusMode,
  onDuplicate,
  onSave,
  onDelete,
  extraBeforeSave,
}) => {
  const { t } = useTranslation()
  const focusLabel = isFocusMode ? t('notesPhase3.exitFocusMode') : t('notesPhase3.focusMode')

  return (
    <Space size="small" wrap>
      {onToggleFocusMode && (
        <Tooltip title={focusLabel}>
          <Button
            size="small"
            icon={isFocusMode ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            aria-label={focusLabel}
            onClick={onToggleFocusMode}
          />
        </Tooltip>
      )}
      {noteId && onDuplicate && (
        <Tooltip title={t('notesPhase3.duplicate')}>
          <Button
            size="small"
            icon={<CopyOutlined />}
            aria-label={t('notesPhase3.duplicate')}
            onClick={onDuplicate}
          />
        </Tooltip>
      )}
      {extraBeforeSave}
      {noteId && onDelete && (
        <Button size="small" danger icon={<DeleteOutlined />} onClick={onDelete} />
      )}
      <Button size="small" type="primary" icon={<SaveOutlined />} onClick={onSave}>
        {saveLabel ?? t('common.save')}
      </Button>
    </Space>
  )
}
