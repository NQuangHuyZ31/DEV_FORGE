import React from 'react'
import { Button, Checkbox, Input, Select, Space, Tag, Typography, Upload } from 'antd'
import { DeleteOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { FormDataItem } from '@/core/types/http'

const { Text } = Typography

interface FormDataEditorProps {
  items: FormDataItem[]
  onChange: (items: FormDataItem[]) => void
}

function createRow(): FormDataItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    key: '',
    type: 'text',
    value: '',
    file: null,
    enabled: true,
  }
}

export const FormDataEditor: React.FC<FormDataEditorProps> = ({ items, onChange }) => {
  const { t } = useTranslation()

  const updateRow = (id: string, patch: Partial<FormDataItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const removeRow = (id: string) => {
    onChange(items.filter((item) => item.id !== id))
  }

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="small">
      {items.map((item) => (
        <div key={item.id} className="flex flex-wrap items-center gap-2">
          <Checkbox
            checked={item.enabled}
            onChange={(e) => updateRow(item.id, { enabled: e.target.checked })}
          />
          <Input
            style={{ width: 180 }}
            value={item.key}
            placeholder={t('apiClient.formKeyPlaceholder')}
            onChange={(e) => updateRow(item.id, { key: e.target.value })}
          />
          <Select
            style={{ width: 92 }}
            value={item.type}
            onChange={(nextType: 'text' | 'file') =>
              updateRow(item.id, {
                type: nextType,
                file: nextType === 'file' ? item.file : null,
              })
            }
            options={[
              { value: 'text', label: t('apiClient.formTypeText') },
              { value: 'file', label: t('apiClient.formTypeFile') },
            ]}
          />
          {item.type === 'text' ? (
            <Input
              style={{ flex: 1, minWidth: 180 }}
              value={item.value}
              placeholder={t('apiClient.formValuePlaceholder')}
              onChange={(e) => updateRow(item.id, { value: e.target.value })}
            />
          ) : (
            <Space style={{ flex: 1, minWidth: 180 }} wrap>
              <Upload
                beforeUpload={(file) => {
                  updateRow(item.id, { file })
                  return false
                }}
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />} size="small">
                  {t('apiClient.selectFileBtn')}
                </Button>
              </Upload>
              {item.file ? (
                <Tag color="blue" closable onClose={() => updateRow(item.id, { file: null })}>
                  {item.file.name} ({Math.max(1, Math.round(item.file.size / 1024))} KB)
                </Tag>
              ) : (
                <Text type="secondary">{t('apiClient.noFileSelected')}</Text>
              )}
            </Space>
          )}
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => removeRow(item.id)}
          />
        </div>
      ))}
      <Button
        type="dashed"
        icon={<PlusOutlined />}
        onClick={() => onChange([...items, createRow()])}
      >
        {t('apiClient.addFormField')}
      </Button>
    </Space>
  )
}
