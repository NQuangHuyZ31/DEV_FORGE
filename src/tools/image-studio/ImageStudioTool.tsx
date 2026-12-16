import React from 'react'
import { Tag } from 'antd'
import { useLocation } from 'react-router-dom'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { CompressConvertPanel } from './components/CompressConvertPanel'
import { FaviconSuitePanel } from './components/FaviconSuitePanel'
import { FrameCreatorPanel } from './components/FrameCreatorPanel'
import { ImageBase64Panel } from './components/ImageBase64Panel'
import { ImageEditorPanel } from './components/ImageEditorPanel'

const SECTION_LABELS: Record<string, string> = {
  '/image-studio': 'Compress & Batch Convert',
  '/image-studio/editor': 'Crop, Filters & Watermark',
  '/image-studio/frame': 'Frame & Image Creator',
  '/image-studio/favicon': 'Favicon & ICO Suite',
  '/image-studio/base64': 'Image ↔ Base64 & SVG',
}

export const ImageStudioTool: React.FC = () => {
  const { pathname } = useLocation()
  const sectionLabel = SECTION_LABELS[pathname] ?? 'Compress & Batch Convert'

  return (
    <div className="tool-container">
      <ToolHeader
        title="Image & Favicon Studio"
        description="100% browser-based Canvas studio: compress WebP/PNG/JPEG, crop & watermark, add macOS/phone frames, and generate multi-size ICO favicons."
        extra={<Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>}
      />

      {pathname === '/image-studio/editor' ? (
        <ImageEditorPanel />
      ) : pathname === '/image-studio/frame' ? (
        <FrameCreatorPanel />
      ) : pathname === '/image-studio/favicon' ? (
        <FaviconSuitePanel />
      ) : pathname === '/image-studio/base64' ? (
        <ImageBase64Panel />
      ) : (
        <CompressConvertPanel />
      )}
    </div>
  )
}
