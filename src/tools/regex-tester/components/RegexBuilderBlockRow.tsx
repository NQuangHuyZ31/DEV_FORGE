import React from 'react'
import { Button, Checkbox, Col, Input, InputNumber, Row, Select, Space, Tag } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import {
  BUILDER_GROUP_OPTIONS,
  BUILDER_KIND_OPTIONS,
  BUILDER_QUANTIFIER_OPTIONS,
} from '../configs/builderOptions'
import type { RegexBuilderBlock } from '../types/regex'

export interface RegexBuilderBlockRowProps {
  block: RegexBuilderBlock
  index: number
  total: number
  onChange: (updated: RegexBuilderBlock) => void
  onMove: (index: number, delta: -1 | 1) => void
  onRemove: (index: number) => void
}

export const RegexBuilderBlockRow: React.FC<RegexBuilderBlockRowProps> = ({
  block,
  index,
  total,
  onChange,
  onMove,
  onRemove,
}) => {
  const { t } = useTranslation()
  const needsValue = block.kind === 'literal' || block.kind === 'charClass' || block.kind === 'alternation'
  const needsMin = block.quantifier === 'exact' || block.quantifier === 'range' || block.quantifier === 'min'
  const needsMax = block.quantifier === 'range'

  return (
    <div className="p-2.5 rounded border border-black/10 dark:border-white/10">
      <div className="flex items-center justify-between gap-2 mb-2">
        <Tag color="blue">{t('regexTester.blockLabel', { index: index + 1 })}</Tag>
        <Space size="small">
          <Button size="small" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => onMove(index, -1)} />
          <Button size="small" icon={<ArrowDownOutlined />} disabled={index === total - 1} onClick={() => onMove(index, 1)} />
          <Button size="small" danger icon={<DeleteOutlined />} disabled={total <= 1} onClick={() => onRemove(index)} />
        </Space>
      </div>

      <Row gutter={[8, 8]}>
        <Col xs={24} sm={10}>
          <Select
            size="small"
            value={block.kind}
            onChange={(kind) => onChange({ ...block, kind })}
            style={{ width: '100%' }}
            options={BUILDER_KIND_OPTIONS}
          />
        </Col>
        <Col xs={24} sm={7}>
          <Select
            size="small"
            value={block.quantifier}
            onChange={(quantifier) => onChange({ ...block, quantifier })}
            style={{ width: '100%' }}
            options={BUILDER_QUANTIFIER_OPTIONS}
          />
        </Col>
        <Col xs={24} sm={7}>
          <Select
            size="small"
            value={block.group}
            onChange={(group) => onChange({ ...block, group })}
            style={{ width: '100%' }}
            options={BUILDER_GROUP_OPTIONS}
          />
        </Col>

        {needsValue && (
          <Col xs={24} sm={block.kind === 'charClass' ? 16 : 24}>
            <Input
              size="small"
              value={block.value ?? ''}
              onChange={(e) => onChange({ ...block, value: e.target.value })}
              placeholder={
                block.kind === 'literal'
                  ? t('regexTester.literalPlaceholder')
                  : block.kind === 'charClass'
                    ? t('regexTester.charClassPlaceholder')
                    : t('regexTester.alternationPlaceholder')
              }
            />
          </Col>
        )}
        {block.kind === 'charClass' && (
          <Col xs={24} sm={8} className="flex items-center">
            <Checkbox checked={!!block.negated} onChange={(e) => onChange({ ...block, negated: e.target.checked })}>
              {t('regexTester.negatedLabel')}
            </Checkbox>
          </Col>
        )}

        {(needsMin || needsMax || block.quantifier !== 'one' || block.group === 'named') && (
          <Col xs={24}>
            <Space wrap size="small">
              {needsMin && (
                <InputNumber size="small" min={0} value={block.min ?? 1} onChange={(v) => onChange({ ...block, min: v ?? 1 })} addonBefore="Min" style={{ width: 110 }} />
              )}
              {needsMax && (
                <InputNumber size="small" min={block.min ?? 0} value={block.max ?? 10} onChange={(v) => onChange({ ...block, max: v ?? 10 })} addonBefore="Max" style={{ width: 110 }} />
              )}
              {block.quantifier !== 'one' && (
                <Checkbox checked={!!block.lazy} onChange={(e) => onChange({ ...block, lazy: e.target.checked })}>
                  {t('regexTester.lazyLabel')}
                </Checkbox>
              )}
              {block.group === 'named' && (
                <Input size="small" value={block.groupName ?? ''} onChange={(e) => onChange({ ...block, groupName: e.target.value })} placeholder={t('regexTester.groupNamePlaceholder')} style={{ width: 140 }} />
              )}
            </Space>
          </Col>
        )}
      </Row>
    </div>
  )
}
