import React, { useState } from 'react'
import { Button, Space, Tag } from 'antd'
import { CheckOutlined, DownloadOutlined, EditOutlined, UndoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'

interface EditableInfraOutputProps {
  value: string
  filename: string
  mimeType?: string
  height?: string
}

export const EditableInfraOutput: React.FC<EditableInfraOutputProps> = ({
  value,
  filename,
  mimeType = 'text/plain',
  height = '340px',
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
    <>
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
          {editing ? t('dockerInfra.doneBtn', { defaultValue: 'Done' }) : t('dockerInfra.editBtn', { defaultValue: 'Edit' })}
        </Button>
        {isModified && (
          <>
            <Button
              size="small"
              icon={<UndoOutlined />}
              onClick={() => { setDraft(null); setEditing(false) }}
            >
              {t('dockerInfra.resetBtn', { defaultValue: 'Reset' })}
            </Button>
            <Tag color="gold" className="!m-0">{t('dockerInfra.editedTag', { defaultValue: 'Edited' })}</Tag>
          </>
        )}
        <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(activeText, filename, mimeType)}>
          {t('dockerInfra.downloadBtn', { defaultValue: 'Download' })}
        </Button>
        <CopyButton text={activeText} size="small" />
      </Space>
      <CodeEditor
        value={activeText}
        readOnly={!editing}
        onChange={editing ? setDraft : undefined}
        language="text"
        enableJsonLint={false}
        height={height}
      />
    </>
  )
}
