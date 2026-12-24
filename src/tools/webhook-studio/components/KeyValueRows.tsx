import React from 'react'
import { Button, Input, Space } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import type { HeaderRow } from '../utils/headerRows'

export interface KeyValueRowsProps {
  rows: HeaderRow[]
  onChange: (rows: HeaderRow[]) => void
  keyPlaceholder?: string
  valuePlaceholder?: string
  addLabel: string
}

export const KeyValueRows: React.FC<KeyValueRowsProps> = ({
  rows,
  onChange,
  keyPlaceholder = 'Header-Name',
  valuePlaceholder = 'Value',
  addLabel,
}) => {
  const update = (idx: number, field: 'key' | 'value', val: string) => {
    onChange(rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r)))
  }

  return (
    <Space orientation="vertical" size={6} className="w-full">
      {rows.map((row, idx) => (
        <div key={idx} className="flex gap-1.5 items-center">
          <Input size="small" placeholder={keyPlaceholder} value={row.key} onChange={(e) => update(idx, 'key', e.target.value)} />
          <Input size="small" placeholder={valuePlaceholder} value={row.value} onChange={(e) => update(idx, 'value', e.target.value)} />
          <Button size="small" danger icon={<DeleteOutlined />} onClick={() => onChange(rows.filter((_, i) => i !== idx))} />
        </div>
      ))}
      <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={() => onChange([...rows, { key: '', value: '' }])}>
        {addLabel}
      </Button>
    </Space>
  )
}
