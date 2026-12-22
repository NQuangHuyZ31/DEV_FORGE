import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderVideoStudio = createLazyRenderer(() =>
  import('./VideoStudioTool').then((m) => m.VideoStudioTool),
)

export const videoStudioRoute: ToolRouteModule = {
  metadata: {
    id: 'video-studio',
    path: '/video-studio',
    code: 'F-17',
    name: 'Video Studio',
    shortName: 'Video Studio',
    description: 'Trim, compress, capture frames/contact sheets, resize aspect ratios, and apply filters to videos 100% in-browser.',
    category: 'workspace',
    icon: 'VideoCameraOutlined',
    tags: ['video', 'trim', 'compress', 'cut', 'frame', 'thumbnail', 'contact sheet', 'filter', 'crop', 'webm', 'mp4'],
    badge: 'New',
    children: [
      { key: 'trim', path: '/video-studio', label: 'Trim & Compress' },
      { key: 'frames', path: '/video-studio/frames', label: 'Frames & Thumbnail' },
      { key: 'editor', path: '/video-studio/editor', label: 'Resize & Filters' },
      { key: 'gif', path: '/video-studio/gif', label: 'GIF Maker' },
      { key: 'audio', path: '/video-studio/audio', label: 'Audio & Convert' },
    ],
  },
  render: () => renderVideoStudio(),
}
