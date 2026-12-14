import React, { useMemo, useState } from 'react'
import { Button, Card, Col, Input, Row, Segmented, Space, Tag, Typography } from 'antd'
import { BuildOutlined, CheckOutlined, SearchOutlined } from '@ant-design/icons'
import { REGEX_PRESETS, type RegexPreset } from '../configs/regexPresets'

const { Text } = Typography

export interface RegexPresetsPanelProps {
  onApplyPreset: (presetId: string) => void
  onOpenBuilder: () => void
}

export const RegexPresetsPanel: React.FC<RegexPresetsPanelProps> = ({
  onApplyPreset,
  onOpenBuilder,
}) => {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return REGEX_PRESETS.filter((p) => {
      const catOk = category === 'all' || p.category === category
      const textOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.pattern.toLowerCase().includes(q)
      return catOk && textOk
    })
  }, [search, category])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Card size="small" className="config-card">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Search presets (email, phone, ipv4, url...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="md:max-w-xs"
          />
          <Space wrap>
            <Segmented
              value={category}
              onChange={(val) => setCategory(String(val))}
              options={[
                { label: 'All', value: 'all' },
                { label: 'Web', value: 'web' },
                { label: 'Format', value: 'format' },
                { label: 'Validation', value: 'validation' },
                { label: 'Vietnam', value: 'vietnam' },
              ]}
            />
            <Button type="dashed" icon={<BuildOutlined />} onClick={onOpenBuilder}>
              Quick Builder
            </Button>
          </Space>
        </div>
      </Card>

      <Row gutter={[16, 16]}>
        {filtered.map((preset: RegexPreset) => (
          <Col xs={24} md={12} key={preset.id}>
            <Card
              size="small"
              title={
                <Space>
                  <Tag color="blue">{preset.category.toUpperCase()}</Tag>
                  <Text strong>{preset.name}</Text>
                </Space>
              }
              extra={
                <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => onApplyPreset(preset.id)}>
                  Use Preset
                </Button>
              }
            >
              <Space direction="vertical" style={{ width: '100%' }} size="small">
                <Text type="secondary">{preset.description}</Text>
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
