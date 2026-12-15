import React, { useState } from 'react'
import { Col, Input, Modal, Row, Select, Space, Typography } from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import type { RegexPreset } from '../configs/regexPresets'

const { Text } = Typography

export interface RegexPresetModalProps {
  open: boolean
  initialPreset?: Partial<RegexPreset>
  onCancel: () => void
  onSave: (payload: Omit<RegexPreset, 'id' | 'isCustom'> & { id?: string }) => void
}

const CATEGORY_OPTIONS: Array<{ value: RegexPreset['category']; label: string }> = [
  { value: 'custom', label: 'Custom' },
  { value: 'web', label: 'Web' },
  { value: 'format', label: 'Format' },
  { value: 'validation', label: 'Validation' },
  { value: 'vietnam', label: 'Vietnam' },
]

export const RegexPresetModal: React.FC<RegexPresetModalProps> = ({
  open,
  initialPreset,
  onCancel,
  onSave,
}) => {
  const [name, setName] = useState(initialPreset?.name ?? '')
  const [category, setCategory] = useState<RegexPreset['category']>(initialPreset?.category ?? 'custom')
  const [pattern, setPattern] = useState(initialPreset?.pattern ?? '')
  const [flags, setFlags] = useState(initialPreset?.flags ?? 'g')
  const [description, setDescription] = useState(initialPreset?.description ?? '')
  const [sampleText, setSampleText] = useState(initialPreset?.sampleText ?? '')

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => onSave({ id: initialPreset?.id, name, category, pattern, flags, description, sampleText })}
      okText={initialPreset?.id ? 'Update Preset' : 'Save Preset'}
      cancelText="Cancel"
      okButtonProps={{ disabled: !name.trim() || !pattern.trim() }}
      width={560}
      title={
        <Space>
          <SaveOutlined />
          <span>{initialPreset?.id ? 'Edit Custom Preset' : 'Save Regex Preset'}</span>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <Row gutter={12}>
          <Col span={14}>
            <Text strong>Preset Name:</Text>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Order Code" className="mt-1" />
          </Col>
          <Col span={10}>
            <Text strong>Category:</Text>
            <Select value={category} onChange={setCategory} style={{ width: '100%', marginTop: 4 }} options={CATEGORY_OPTIONS} />
          </Col>
        </Row>
        <Row gutter={12}>
          <Col span={18}>
            <Text strong>Regex Pattern:</Text>
            <Input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="^ORD-\d{4}$" className="mt-1 monospace-editor" />
          </Col>
          <Col span={6}>
            <Text strong>Flags:</Text>
            <Input value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="gi" className="mt-1 monospace-editor" />
          </Col>
        </Row>
        <div>
          <Text strong>Description:</Text>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description of what this regex matches" className="mt-1" />
        </div>
        <div>
          <Text strong>Sample Text:</Text>
          <Input.TextArea rows={3} value={sampleText} onChange={(e) => setSampleText(e.target.value)} placeholder="Sample input for quick testing" className="mt-1 monospace-editor" />
        </div>
      </Space>
    </Modal>
  )
}
