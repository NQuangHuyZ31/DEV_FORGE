import React, { useMemo, useState } from 'react'
import { Button, Card, Col, Input, Row, Segmented, Space, Tag, Typography } from 'antd'
import { BuildOutlined, CheckOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { RegexPreset } from '../configs/regexPresets'

const { Text } = Typography

export interface RegexPresetsPanelProps {
  presets: RegexPreset[]
  syncMode: 'cloud' | 'local'
  onApplyPreset: (presetId: string) => void
  onOpenBuilder: () => void
  onCreatePreset: () => void
  onEditPreset: (preset: RegexPreset) => void
  onDeletePreset: (presetId: string) => void
}

export const RegexPresetsPanel: React.FC<RegexPresetsPanelProps> = (props) => {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return props.presets.filter((p) => {
      const catOk =
        category === 'all' ||
        (category === 'saved' ? Boolean(p.isCustom) : p.category === category)
      const textOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.pattern.toLowerCase().includes(q)
      return catOk && textOk
    })
  }, [props.presets, search, category])

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <Card size="small" className="config-card">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <Space wrap>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder={t('regexTester.searchPresetsPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="md:w-60"
            />
            <Tag color={props.syncMode === 'cloud' ? 'green' : 'default'}>
              {props.syncMode === 'cloud' ? t('regexTester.cloudSynced') : t('regexTester.localStorage')}
            </Tag>
          </Space>
          <Space wrap>
            <Segmented
              value={category}
              onChange={(val) => setCategory(String(val))}
              options={[
                { label: t('regexTester.catAll'), value: 'all' },
                { label: t('regexTester.catSaved'), value: 'saved' },
                { label: t('regexTester.catWeb'), value: 'web' },
                { label: t('regexTester.catFormat'), value: 'format' },
                { label: t('regexTester.catValidation'), value: 'validation' },
                { label: t('regexTester.catVietnam'), value: 'vietnam' },
              ]}
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={props.onCreatePreset}>
              {t('regexTester.newPresetBtn')}
            </Button>
            <Button type="dashed" icon={<BuildOutlined />} onClick={props.onOpenBuilder}>
              {t('regexTester.quickBuilderBtn')}
            </Button>
          </Space>
        </div>
      </Card>

      <Row gutter={[16, 16]}>
        {filtered.map((preset) => (
          <Col xs={24} md={12} key={preset.id}>
            <Card
              size="small"
              title={
                <Space>
                  <Tag color={preset.isCustom ? 'purple' : 'blue'}>
                    {preset.isCustom ? 'CUSTOM' : preset.category.toUpperCase()}
                  </Tag>
                  <Text strong>{preset.name}</Text>
                </Space>
              }
              extra={
                <Space size="small">
                  {preset.isCustom && (
                    <>
                      <Button size="small" icon={<EditOutlined />} aria-label={`Edit ${preset.name}`} onClick={() => props.onEditPreset(preset)} />
                      <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Delete ${preset.name}`} onClick={() => props.onDeletePreset(preset.id)} />
                    </>
                  )}
                  <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => props.onApplyPreset(preset.id)}>
                    {t('regexTester.usePresetBtn')}
                  </Button>
                </Space>
              }
            >
              <Space orientation="vertical" style={{ width: '100%' }} size="small">
                <Text type="secondary">{preset.description || t('regexTester.customPresetFallback')}</Text>
                <Text code className="block break-all">
                  /{preset.pattern}/{preset.flags}
                </Text>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </Space>
  )
}
