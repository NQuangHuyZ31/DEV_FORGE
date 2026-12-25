import React from 'react'
import { Button, Col, Row, Segmented, Slider, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { IMAGE_EFFECT_PRESETS, UPSCALE_PRESETS } from '../configs/imagePresets'
import type { DenoiseLevel, EditorFilterOptions, SharpenMode } from '../types/imageStudio'

const { Text } = Typography

export interface ImageEffectControlsProps {
  opts: EditorFilterOptions
  onChange: (patch: Partial<EditorFilterOptions>) => void
}

export const ImageEffectControls: React.FC<ImageEffectControlsProps> = ({ opts, onChange }) => {
  const { t } = useTranslation()

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="small">
      <div>
        <Text strong className="text-xs block mb-1">{t('imageStudio.upscaleLabel')}</Text>
        <Space wrap size={4}>
          {UPSCALE_PRESETS.map((p) => (
            <Button key={p.label} size="small" type={opts.targetWidth === p.value ? 'primary' : 'default'} onClick={() => onChange({ targetWidth: p.value })}>
              {p.label}
            </Button>
          ))}
        </Space>
      </div>

      <div>
        <Text strong className="text-xs block mb-1">{t('imageStudio.effectPresetsLabel')}</Text>
        <Space wrap size={4}>
          {IMAGE_EFFECT_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              size="small"
              type={opts.effectPreset === preset.id ? 'primary' : 'default'}
              onClick={() => onChange({ effectPreset: preset.id, ...preset.patch })}
            >
              {preset.label}
            </Button>
          ))}
        </Space>
      </div>

      <Row gutter={8}>
        <Col span={12}>
          <Text className="text-xs block mb-1">{t('imageStudio.sharpenModeLabel')}</Text>
          <Segmented
            size="small"
            block
            value={opts.sharpenMode}
            onChange={(v) => onChange({ sharpenMode: v as SharpenMode })}
            options={[{ label: t('imageStudio.modePhoto'), value: 'photo' }, { label: t('imageStudio.modeTextUi'), value: 'text' }]}
          />
        </Col>
        <Col span={12}>
          <Text className="text-xs block mb-1">{t('imageStudio.preDenoiseLabel')}</Text>
          <Segmented
            size="small"
            block
            value={opts.denoise}
            onChange={(v) => onChange({ denoise: v as DenoiseLevel })}
            options={[{ label: t('imageStudio.denoiseOff'), value: 'off' }, { label: t('imageStudio.denoiseLight'), value: 'light' }, { label: t('imageStudio.denoiseMed'), value: 'medium' }]}
          />
        </Col>
      </Row>

      <Row gutter={8}>
        <Col span={12}><Text className="text-xs">{t('imageStudio.sharpenLabel', { val: opts.sharpen })}</Text><Slider min={0} max={100} value={opts.sharpen} onChange={(v) => onChange({ sharpen: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.vignetteLabel', { val: opts.vignette })}</Text><Slider min={0} max={100} value={opts.vignette} onChange={(v) => onChange({ vignette: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.brightnessLabel', { val: opts.brightness })}</Text><Slider min={50} max={160} value={opts.brightness} onChange={(v) => onChange({ brightness: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.contrastLabel', { val: opts.contrast })}</Text><Slider min={50} max={160} value={opts.contrast} onChange={(v) => onChange({ contrast: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.saturationLabel', { val: opts.saturate })}</Text><Slider min={0} max={200} value={opts.saturate} onChange={(v) => onChange({ saturate: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.grayscaleLabel', { val: opts.grayscale })}</Text><Slider min={0} max={100} value={opts.grayscale} onChange={(v) => onChange({ grayscale: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.sepiaLabel', { val: opts.sepia })}</Text><Slider min={0} max={100} value={opts.sepia} onChange={(v) => onChange({ sepia: v })} /></Col>
        <Col span={12}><Text className="text-xs">{t('imageStudio.blurLabel', { val: opts.blur })}</Text><Slider min={0} max={10} value={opts.blur} onChange={(v) => onChange({ blur: v })} /></Col>
      </Row>
    </Space>
  )
}
