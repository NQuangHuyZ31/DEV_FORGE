import React, { useState } from 'react'
import { Tag } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { RequireAuth } from '@/core/components/auth/RequireAuth'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useCloudStorageProviders } from './hooks/useCloudStorageProviders'
import type { ImageStudioTargetTab, SharedStudioImage } from './types/imageStudio'
import { CompressConvertPanel } from './components/CompressConvertPanel'
import { FaviconSuitePanel } from './components/FaviconSuitePanel'
import { FrameCreatorPanel } from './components/FrameCreatorPanel'
import { ImageBase64Panel } from './components/ImageBase64Panel'
import { ImageEditorPanel } from './components/ImageEditorPanel'
import { SavedCloudImagesPanel } from './components/SavedCloudImagesPanel'

const SECTION_LABELS: Record<string, string> = {
  '/image-studio': 'Compress & Batch Convert',
  '/image-studio/editor': 'Crop, Filters & Effects',
  '/image-studio/frame': 'Add Frame',
  '/image-studio/favicon': 'Favicon & ICO Suite',
  '/image-studio/base64': 'Image ↔ Base64 & SVG',
  '/image-studio/saved': 'Saved Cloud Images',
}

export const ImageStudioTool: React.FC = () => {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [sharedImage, setSharedImage] = useState<SharedStudioImage | null>(null)
  const { providers: cloudProviders } = useCloudStorageProviders()
  const subKey = pathname.endsWith('/editor') ? 'editor' : pathname.endsWith('/frame') ? 'frame' : pathname.endsWith('/favicon') ? 'favicon' : pathname.endsWith('/base64') ? 'base64' : pathname.endsWith('/saved') ? 'saved' : 'compress'
  const sectionLabel = t(`submenus.image-studio.${subKey}`, { defaultValue: SECTION_LABELS[pathname] ?? 'Compress & Batch Convert' })

  const handleSendToTab = (tab: ImageStudioTargetTab, blob: Blob, name: string) => {
    const file = new File([blob], name, { type: blob.type || 'image/png' })
    setSharedImage({ file, name })
    void navigate(tab === 'compress' ? '/image-studio' : `/image-studio/${tab}`)
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.image-studio.title')}
        description={t('toolMeta.image-studio.desc')}
        extra={<Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>}
      />

      {pathname === '/image-studio/editor' ? (
        <ImageEditorPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} cloudProviders={cloudProviders} />
      ) : pathname === '/image-studio/frame' ? (
        <FrameCreatorPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} cloudProviders={cloudProviders} />
      ) : pathname === '/image-studio/favicon' ? (
        <FaviconSuitePanel initialFile={sharedImage?.file} />
      ) : pathname === '/image-studio/base64' ? (
        <ImageBase64Panel />
      ) : pathname === '/image-studio/saved' ? (
        <RequireAuth><SavedCloudImagesPanel /></RequireAuth>
      ) : (
        <CompressConvertPanel initialFile={sharedImage?.file} onSendToTab={handleSendToTab} cloudProviders={cloudProviders} />
      )}
    </div>
  )
}
