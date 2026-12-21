import React, { useState } from 'react'
import { Button, Input, Space, Tag } from 'antd'
import { CheckOutlined, DownloadOutlined, EditOutlined, UndoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'

export interface EditableOutputProps {
  value: string
  variant?: 'textarea' | 'code'
  filename?: string
  mimeType?: string
  rows?: number
  height?: string
  language?: 'json' | 'markdown' | 'text'
  ariaLabel?: string
}

export const EditableOutput: React.FC<EditableOutputProps> = ({
  value,
  variant = 'textarea',
  filename,
  mimeType = 'text/plain',
  rows = 2,
  height = '340px',
  language = 'text',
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
          {editing ? t('common.done', { defaultValue: 'Done' }) : t('common.edit', { defaultValue: 'Edit' })}
        </Button>
        {isModified && (
          <>
            <Button
              size="small"
              icon={<UndoOutlined />}
              onClick={() => { setDraft(null); setEditing(false) }}
            >
              {t('common.reset', { defaultValue: 'Reset' })}
            </Button>
            <Tag color="gold" className="!m-0">{t('common.edited', { defaultValue: 'Edited' })}</Tag>
          </>
        )}
        {filename && (
          <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(activeText, filename, mimeType)}>
            {t('common.download', { defaultValue: 'Download' })}
          </Button>
        )}
        <CopyButton text={activeText} size="small" />
      </Space>
      {variant === 'code' ? (
        <CodeEditor
          value={activeText}
          readOnly={!editing}
          onChange={editing ? setDraft : undefined}
          language={language}
          enableJsonLint={false}
          height={height}
        />
      ) : (
        <Input.TextArea
          aria-label={ariaLabel}
          value={activeText}
          readOnly={!editing}
          onChange={editing ? (e) => setDraft(e.target.value) : undefined}
          rows={rows}
          className="monospace-editor"
        />
      )}
    </div>
  )
}
