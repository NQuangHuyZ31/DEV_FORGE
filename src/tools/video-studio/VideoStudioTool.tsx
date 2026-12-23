import React from 'react'
import { useLocation } from 'react-router-dom'
import { Space, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { VideoAudioPanel } from './components/VideoAudioPanel'
import { VideoDropzone } from './components/VideoDropzone'
import { VideoEditorPanel } from './components/VideoEditorPanel'
import { VideoFramesPanel } from './components/VideoFramesPanel'
import { VideoGifPanel } from './components/VideoGifPanel'
import { VideoTrimPanel } from './components/VideoTrimPanel'
import { useVideoSource } from './hooks/useVideoSource'

export const VideoStudioTool: React.FC = () => {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const source = useVideoSource()

  const activeView = pathname === '/video-studio/frames'
    ? 'frames'
    : pathname === '/video-studio/editor'
      ? 'editor'
      : pathname === '/video-studio/gif'
        ? 'gif'
        : pathname === '/video-studio/audio'
          ? 'audio'
          : 'trim'

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.video-studio.title')}
        description={t('toolMeta.video-studio.desc')}
        extra={
          <Tag color="blue" style={{ marginInlineEnd: 0 }}>
            {t(`submenus.video-studio.${activeView}`)}
          </Tag>
        }
      />

      <Space orientation="vertical" size="middle" className="w-full mt-3">
        <VideoDropzone
          meta={source.meta}
          onSelectFile={source.loadFile}
          onClear={source.clear}
        />

        {activeView === 'gif' ? (
          <VideoGifPanel key={source.url ?? 'gif-images'} file={source.file} srcUrl={source.url} meta={source.meta} onLoadedMetadata={source.updateMetaFromElement} />
        ) : source.url && source.meta && source.file && (
          activeView === 'frames' ? (
            <VideoFramesPanel key={source.url} srcUrl={source.url} meta={source.meta} onLoadedMetadata={source.updateMetaFromElement} />
          ) : activeView === 'editor' ? (
            <VideoEditorPanel key={source.url} srcUrl={source.url} meta={source.meta} onLoadedMetadata={source.updateMetaFromElement} />
          ) : activeView === 'audio' ? (
            <VideoAudioPanel key={source.url} file={source.file} srcUrl={source.url} meta={source.meta} onLoadedMetadata={source.updateMetaFromElement} />
          ) : (
            <VideoTrimPanel key={source.url} srcUrl={source.url} meta={source.meta} onLoadedMetadata={source.updateMetaFromElement} />
          )
        )}
      </Space>
    </div>
  )
}
