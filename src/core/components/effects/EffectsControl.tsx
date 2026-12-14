import React from 'react'
import { Button, Divider, Popover, Space, Switch, Tooltip, Typography } from 'antd'
import { ThunderboltFilled, ThunderboltOutlined } from '@ant-design/icons'
import type { UiEffectKey, UiEffectsSettings } from '@/core/types/effects'

const { Text } = Typography

export interface EffectsControlProps {
  settings: UiEffectsSettings
  compact?: boolean
  onSetEnabled: (enabled: boolean) => void
  onToggleEffect: (key: UiEffectKey, value: boolean) => void
  onApplyPreset: (preset: 'all' | 'click-only') => void
}

const EFFECT_ITEMS: Array<{ key: UiEffectKey; label: string; hint: string }> = [
  { key: 'clickBurst', label: 'Click Spark & Ripple', hint: 'Particle burst & wave on click' },
  { key: 'cursorTrail', label: 'Cursor Glow Trail', hint: 'Spring-physics aura following pointer' },
  { key: 'cardSpotlight', label: 'Card Spotlight Hover', hint: 'Soft radial light across cards' },
]

export const EffectsControl: React.FC<EffectsControlProps> = ({
  settings,
  compact = false,
  onSetEnabled,
  onToggleEffect,
  onApplyPreset,
}) => {
  const content = (
    <div style={{ width: 260 }}>
      <div className="flex items-center justify-between gap-3">
        <Text strong>Enable UI Effects</Text>
        <Switch
          checked={settings.enabled}
          onChange={onSetEnabled}
          aria-label="Enable UI Effects"
        />
      </div>

      <Divider style={{ margin: '10px 0' }} />

      <Space direction="vertical" style={{ width: '100%' }} size="small">
        {EFFECT_ITEMS.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-2">
            <div>
              <Text style={{ display: 'block', fontSize: 13 }}>{item.label}</Text>
              <Text type="secondary" style={{ fontSize: 11 }}>{item.hint}</Text>
            </div>
            <Switch
              size="small"
              disabled={!settings.enabled}
              checked={settings[item.key]}
              onChange={(checked) => onToggleEffect(item.key, checked)}
              aria-label={item.label}
            />
          </div>
        ))}
      </Space>

      <Divider style={{ margin: '10px 0' }} />

      <Space size="small">
        <Button size="small" onClick={() => onApplyPreset('all')}>Enable All</Button>
        <Button size="small" onClick={() => onApplyPreset('click-only')}>Click Only</Button>
      </Space>
    </div>
  )

  return (
    <Popover content={content} title="Interactive Effects" trigger="click" placement="bottomRight">
      <Tooltip title={settings.enabled ? 'UI Effects: On' : 'UI Effects: Off'}>
        <Button
          type="text"
          icon={
            settings.enabled ? (
              <ThunderboltFilled style={{ color: '#1677ff' }} />
            ) : (
              <ThunderboltOutlined />
            )
          }
          aria-label="UI Effects Settings"
        >
          {!compact && 'Effects'}
        </Button>
      </Tooltip>
    </Popover>
  )
}
