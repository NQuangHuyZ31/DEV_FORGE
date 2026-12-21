import React from 'react'
import { Button, Card, Col, Input, Row, Select, Space, Typography } from 'antd'
import { RotateLeftOutlined, RotateRightOutlined, SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CROP_RATIOS, INITIAL_EDITOR_OPTS, SHAPE_MASK_OPTIONS } from '../configs/imagePresets'
import type { CropAspectRatio, EditorFilterOptions, ImageShapeMask, WatermarkPosition } from '../types/imageStudio'
import { ImageAiUpscaleBar, type AiUpscaleMeta } from './ImageAiUpscaleBar'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'
import { ImageEffectControls } from './ImageEffectControls'
import type { ImageProcessState } from './ImageProcessBar'

const { Text } = Typography

export interface ImageEditorControlsProps {
  opts: EditorFilterOptions
  srcUrl: string | null
  fileName: string
  exporting: boolean
  onPatch: (patch: Partial<EditorFilterOptions>) => void
  onReset: () => void
  onFileSelect: (file: File) => void
  onUpscaleComplete: (file: File, meta: AiUpscaleMeta) => void
  onProgress: (state: ImageProcessState) => void
}

export const ImageEditorControls: React.FC<ImageEditorControlsProps> = ({
  opts,
  srcUrl,
  fileName,
  exporting,
  onPatch,
  onReset,
  onFileSelect,
  onUpscaleComplete,
  onProgress,
}) => {
  const { t } = useTranslation()

  return (
    <Card
      title={<Text strong>{t('imageStudio.editorTitle')}</Text>}
      extra={<Button size="small" onClick={onReset}>{t('common.reset')}</Button>}
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="small">
        <ImageDropzone onFilesSelected={([file]) => onFileSelect(file)} />
        <Space wrap>
          <Button size="small" icon={<RotateLeftOutlined />} onClick={() => onPatch({ rotate: (opts.rotate - 90) % 360 })}>-90°</Button>
          <Button size="small" icon={<RotateRightOutlined />} onClick={() => onPatch({ rotate: (opts.rotate + 90) % 360 })}>+90°</Button>
          <Button size="small" type={opts.flipH ? 'primary' : 'default'} icon={<SwapOutlined />} onClick={() => onPatch({ flipH: !opts.flipH })}>{t('imageStudio.flipH')}</Button>
          <Button size="small" type={opts.flipV ? 'primary' : 'default'} onClick={() => onPatch({ flipV: !opts.flipV })}>{t('imageStudio.flipV')}</Button>
        </Space>
        <Row gutter={8}>
          <Col span={12}>
            <Text strong>{t('imageStudio.shapeMaskLabel')}</Text>
            <Select aria-label="Shape Mask" value={opts.shape} onChange={(v: ImageShapeMask) => onPatch({ shape: v })} style={{ width: '100%', marginTop: 4 }} options={SHAPE_MASK_OPTIONS} />
          </Col>
          <Col span={12}>
            <Text strong>{t('imageStudio.cropRatioLabel')}</Text>
            <Select aria-label="Crop Aspect Ratio" value={opts.cropRatio} onChange={(v: CropAspectRatio) => onPatch({ cropRatio: v })} style={{ width: '100%', marginTop: 4 }} options={CROP_RATIOS} />
          </Col>
        </Row>
        <ImageAlignmentControls zoom={opts.zoom} offsetX={opts.offsetX} offsetY={opts.offsetY} onChange={onPatch} />
        <ImageAiUpscaleBar
          srcUrl={srcUrl ?? null}
          fileName={fileName}
          disabled={exporting}
          onProgress={onProgress}
          onComplete={(f, meta) => { onUpscaleComplete(f, meta); onPatch({ targetWidth: INITIAL_EDITOR_OPTS.targetWidth }) }}
        />
        <ImageEffectControls opts={opts} onChange={onPatch} />
        <Input value={opts.watermarkText} onChange={(e) => onPatch({ watermarkText: e.target.value })} placeholder={t('imageStudio.watermarkPlaceholder')} />
        <Row gutter={8}>
          <Col span={16}>
            <Select
              size="small"
              value={opts.watermarkPosition}
              onChange={(v: WatermarkPosition) => onPatch({ watermarkPosition: v })}
              style={{ width: '100%' }}
              options={['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'].map((v) => ({ value: v, label: v }))}
            />
          </Col>
          <Col span={8}>
            <Input size="small" type="color" value={opts.watermarkColor} onChange={(e) => onPatch({ watermarkColor: e.target.value })} style={{ padding: 2 }} />
          </Col>
        </Row>
      </Space>
    </Card>
  )
}
