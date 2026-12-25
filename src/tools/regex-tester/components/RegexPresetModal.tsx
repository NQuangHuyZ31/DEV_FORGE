import React, { useState } from 'react'
import { Col, Input, Modal, Row, Select, Space, Typography } from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { RegexPreset } from '../configs/regexPresets'

const { Text } = Typography

export interface RegexPresetModalProps {
  open: boolean
  initialPreset?: Partial<RegexPreset>
  onCancel: () => void
  onSave: (payload: Omit<RegexPreset, 'id' | 'isCustom'> & { id?: string }) => void
}

export const RegexPresetModal: React.FC<RegexPresetModalProps> = ({
  open,
  initialPreset,
  onCancel,
  onSave,
}) => {
  const { t } = useTranslation()
  const [name, setName] = useState(initialPreset?.name ?? '')
  const [category, setCategory] = useState<RegexPreset['category']>(initialPreset?.category ?? 'custom')
  const [pattern, setPattern] = useState(initialPreset?.pattern ?? '')
  const [flags, setFlags] = useState(initialPreset?.flags ?? 'g')
  const [description, setDescription] = useState(initialPreset?.description ?? '')
  const [sampleText, setSampleText] = useState(initialPreset?.sampleText ?? '')

  const categoryOptions: Array<{ value: RegexPreset['category']; label: string }> = [
    { value: 'custom', label: t('regexTester.catCustom') },
    { value: 'web', label: t('regexTester.catWeb') },
    { value: 'format', label: t('regexTester.catFormat') },
    { value: 'validation', label: t('regexTester.catValidation') },
    { value: 'vietnam', label: t('regexTester.catVietnam') },
  ]

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => onSave({ id: initialPreset?.id, name, category, pattern, flags, description, sampleText })}
      okText={initialPreset?.id ? t('regexTester.updatePreset') : t('regexTester.savePreset')}
      cancelText={t('common.cancel')}
      okButtonProps={{ disabled: !name.trim() || !pattern.trim() }}
      width={560}
      title={
        <Space>
          <SaveOutlined />
          <span>{initialPreset?.id ? t('regexTester.editPresetTitle') : t('regexTester.savePresetTitle')}</span>
        </Space>
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <Row gutter={12}>
          <Col span={14}>
            <Text strong>{t('regexTester.presetNameLabel')}</Text>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('regexTester.presetNamePlaceholder')} className="mt-1" />
          </Col>
          <Col span={10}>
            <Text strong>{t('regexTester.categoryLabel')}</Text>
            <Select value={category} onChange={setCategory} style={{ width: '100%', marginTop: 4 }} options={categoryOptions} />
          </Col>
        </Row>
        <Row gutter={12}>
          <Col span={18}>
            <Text strong>{t('regexTester.regexPatternLabel')}</Text>
            <Input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="^ORD-\d{4}$" className="mt-1 monospace-editor" />
          </Col>
          <Col span={6}>
            <Text strong>{t('regexTester.flagsLabel')}</Text>
            <Input value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="gi" className="mt-1 monospace-editor" />
          </Col>
        </Row>
        <div>
          <Text strong>{t('regexTester.descriptionLabel')}</Text>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('regexTester.descriptionPlaceholder')} className="mt-1" />
        </div>
        <div>
          <Text strong>{t('regexTester.sampleTextLabel')}</Text>
          <Input.TextArea rows={3} value={sampleText} onChange={(e) => setSampleText(e.target.value)} placeholder={t('regexTester.sampleTextPlaceholder')} className="mt-1 monospace-editor" />
        </div>
      </Space>
    </Modal>
  )
}
