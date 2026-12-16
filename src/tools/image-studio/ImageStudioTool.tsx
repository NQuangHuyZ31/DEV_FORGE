import React, { useState } from 'react'
import { Tag } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import type { ImageStudioTargetTab, SharedStudioImage } from './types/imageStudio'
import { CompressConvertPanel } from './components/CompressConvertPanel'
import { FaviconSuitePanel } from './components/FaviconSuitePanel'
import { FrameCreatorPanel } from './components/FrameCreatorPanel'
import { ImageBase64Panel } from './components/ImageBase64Panel'
import { ImageEditorPanel } from './components/ImageEditorPanel'

const SECTION_LABELS: Record<string, string> = {
  '/image-studio': 'Compress & Batch Convert',
  '/image-studio/editor': 'Crop, Filters & Effects',
  '/image-studio/frame': 'Add Frame',
  '/image-studio/favicon': 'Favicon & ICO Suite',
  '/image-studio/base64': 'Image ↔ Base64 & SVG',
}

export const ImageStudioTool: React.FC = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [sharedImage, setSharedImage] = useState<SharedStudioImage | null>(null)
  const sectionLabel = SECTION_LABELS[pathname] ?? 'Compress & Batch Convert'

  const handleSendToTab = (tab: ImageStudioTargetTab, blob: Blob, name: string) => {
    const file = new File([blob], name, { type: blob.type || 'image/png' })
    setSharedImage({ file, name })
    void navigate(tab === 'compress' ? '/image-studio' : `/image-studio/${tab}`)
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title="Image & Favicon Studio"
        description="100% browser-based studio with Lanczos3 sharpening (Pica), crop & effects, custom frames, palette extraction, and multi-size ICO favicons."
        extra={<Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>}
      />

      {pathname === '/image-studio/editor' ? (
        <ImageEditorPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} />
      ) : pathname === '/image-studio/frame' ? (
        <FrameCreatorPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} />
      ) : pathname === '/image-studio/favicon' ? (
        <FaviconSuitePanel initialFile={sharedImage?.file} />
      ) : pathname === '/image-studio/base64' ? (
        <ImageBase64Panel />
      ) : (
        <CompressConvertPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} />
      )}
    </div>
  )
}
