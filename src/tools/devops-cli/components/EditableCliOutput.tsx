import React, { useState } from 'react'
import { Button, Input, Space, Tag } from 'antd'
import { CheckOutlined, DownloadOutlined, EditOutlined, UndoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'

interface EditableCliOutputProps {
  value: string
  rows?: number
  filename?: string
  ariaLabel?: string
}

export const EditableCliOutput: React.FC<EditableCliOutputProps> = ({
  value,
  rows = 2,
  filename,
  ariaLabel,
}) => {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [prevValue, setPrevValue] = useState(value)

  if (value !== prevValue) {
    setPrevValue(value)
    setDraft(null)
    setEditing(false)
  }

  const activeText = draft ?? value
  const isModified = draft !== null && draft !== value

  return (
    <div>
      <Space size="small" wrap className="mb-2">
        <Button
          size="small"
          type={editing ? 'primary' : 'default'}
          icon={editing ? <CheckOutlined /> : <EditOutlined />}
          onClick={() => {
            if (!editing && draft === null) setDraft(value)
            setEditing((prev) => !prev)
          }}
        >
          {editing ? t('devopsCli.doneBtn', { defaultValue: 'Done' }) : t('devopsCli.editBtn', { defaultValue: 'Edit' })}
        </Button>
        {isModified && (
          <>
            <Button
              size="small"
              icon={<UndoOutlined />}
              onClick={() => { setDraft(null); setEditing(false) }}
            >
              {t('devopsCli.resetBtn', { defaultValue: 'Reset' })}
            </Button>
            <Tag color="gold" className="!m-0">{t('devopsCli.editedTag', { defaultValue: 'Edited' })}</Tag>
          </>
        )}
        {filename && (
          <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(activeText, filename, 'text/plain')}>
            {t('devopsCli.downloadBtn', { defaultValue: 'Download' })}
          </Button>
        )}
        <CopyButton text={activeText} size="small" />
      </Space>
      <Input.TextArea
        aria-label={ariaLabel}
        value={activeText}
        readOnly={!editing}
        onChange={editing ? (e) => setDraft(e.target.value) : undefined}
        rows={rows}
        className="monospace-editor"
      />
    </div>
  )
}
