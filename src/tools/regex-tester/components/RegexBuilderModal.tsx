import React, { useMemo, useState } from 'react'
import { Button, Modal, Radio, Select, Space, Typography } from 'antd'
import { BuildOutlined, PlusOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { BUILDER_ANCHOR_OPTIONS } from '../configs/builderOptions'
import type { BuilderAnchor, RegexBuilderBlock } from '../types/regex'
import { buildPatternFromBlocks } from '../utils/regexBuilder'
import { RegexBuilderBlockRow } from './RegexBuilderBlockRow'

const { Paragraph, Text } = Typography

export interface RegexBuilderModalProps {
  open: boolean
  onCancel: () => void
  onApply: (generatedPattern: string, mode: 'replace' | 'append') => void
}

const createBlock = (kind: RegexBuilderBlock['kind'] = 'digits'): RegexBuilderBlock => ({
  id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  kind,
  quantifier: 'plus',
  group: 'none',
})

export const RegexBuilderModal: React.FC<RegexBuilderModalProps> = ({ open, onCancel, onApply }) => {
  const [blocks, setBlocks] = useState<RegexBuilderBlock[]>([createBlock('digits')])
  const [anchor, setAnchor] = useState<BuilderAnchor>('anywhere')
  const [applyMode, setApplyMode] = useState<'replace' | 'append'>('replace')

  const previewPattern = useMemo(() => buildPatternFromBlocks(blocks, anchor), [blocks, anchor])

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    setBlocks(next)
  }

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => previewPattern && onApply(previewPattern, applyMode)}
      okText={applyMode === 'replace' ? 'Replace Pattern' : 'Append to Pattern'}
      cancelText="Close"
      okButtonProps={{ disabled: !previewPattern }}
      width={680}
      title={
        <Space>
          <BuildOutlined style={{ color: '#1677ff' }} />
          <span>Visual Regex Builder</span>
        </Space>
      }
    >
      <Paragraph type="secondary">
        Chain multiple character blocks, quantifiers, groups, and anchors with live regex preview.
      </Paragraph>

      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
          {blocks.map((block, index) => (
            <RegexBuilderBlockRow
              key={block.id}
              block={block}
              index={index}
              total={blocks.length}
              onChange={(updated) => setBlocks((prev) => prev.map((b, i) => (i === index ? updated : b)))}
              onMove={handleMove}
              onRemove={(idx) => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button size="small" icon={<PlusOutlined />} onClick={() => setBlocks((prev) => [...prev, createBlock('letters')])}>
            Add Block
          </Button>
          <Space size="small">
            <Text strong>Anchor:</Text>
            <Select size="small" value={anchor} onChange={setAnchor} style={{ width: 200 }} options={BUILDER_ANCHOR_OPTIONS} />
          </Space>
        </div>

        <div className="p-2.5 rounded border border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
          <Text code className="break-all">
            {previewPattern || '(empty pattern)'}
          </Text>
          <CopyButton text={previewPattern} size="small" />
        </div>

        <Radio.Group value={applyMode} onChange={(e) => setApplyMode(e.target.value as 'replace' | 'append')} size="small">
          <Radio value="replace">Replace current pattern</Radio>
          <Radio value="append">Append to current pattern</Radio>
        </Radio.Group>
      </Space>
    </Modal>
  )
}
