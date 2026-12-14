import React from 'react'
import { Button, Checkbox, Input, Typography, Empty } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import type { KeyValuePair } from '@/core/types/http'

const { Text } = Typography

interface KeyValueEditorProps {
  items: KeyValuePair[]
  onChange: (items: KeyValuePair[]) => void
  description: string
  addLabel: string
  emptyText: string
  keyPlaceholder: string
  valuePlaceholder: string
}

export const KeyValueEditor: React.FC<KeyValueEditorProps> = ({
  items,
  onChange,
  description,
  addLabel,
  emptyText,
  keyPlaceholder,
  valuePlaceholder,
}) => {
  const addItem = () => {
    onChange([...items, { id: String(Date.now()), key: '', value: '', enabled: true }])
  }

  const updateItem = <K extends keyof KeyValuePair>(
    id: string,
    field: K,
    value: KeyValuePair[K]
  ) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)))
  }

  const deleteItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id))
  }

  return (
    <div>
      <div className="mb-2.5 flex flex-wrap justify-between items-center gap-2">
        <Text type="secondary">{description}</Text>
        <Button size="small" icon={<PlusOutlined />} onClick={addItem}>
          {addLabel}
        </Button>
      </div>
      {items.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText}>
          <Button size="small" type="dashed" onClick={addItem}>
            {addLabel}
          </Button>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2"
            >
              <Checkbox
                checked={item.enabled}
                onChange={(e) => updateItem(item.id, 'enabled', e.target.checked)}
                aria-label="Enable row"
              />
              <Input
                placeholder={keyPlaceholder}
                value={item.key}
                onChange={(e) => updateItem(item.id, 'key', e.target.value)}
                disabled={!item.enabled}
              />
              <Input
                placeholder={valuePlaceholder}
                value={item.value}
                onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                disabled={!item.enabled}
              />
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                onClick={() => deleteItem(item.id)}
                aria-label="Delete row"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
