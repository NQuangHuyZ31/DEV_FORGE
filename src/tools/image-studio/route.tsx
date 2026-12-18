import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderImageStudio = createLazyRenderer(() =>
  import('./ImageStudioTool').then((m) => m.ImageStudioTool),
)

export const imageStudioRoute: ToolRouteModule = {
  metadata: {
    id: 'image-studio',
    path: '/image-studio',
    code: 'F-10',
    name: 'Image & Favicon Studio',
    shortName: 'Image Studio',
    description: 'Compress images to WebP/PNG, crop/filter/frame mockups, convert Base64/SVG, and export multi-size ICO favicons.',
    category: 'workspace',
    icon: 'PictureOutlined',
    tags: ['image', 'compress', 'webp', 'png', 'ico', 'favicon', 'resize', 'crop', 'frame', 'base64', 'svg'],
    badge: 'New',
    children: [
      { key: 'compress', path: '/image-studio', label: 'Compress & Convert' },
      { key: 'editor', path: '/image-studio/editor', label: 'Crop & Filters' },
      { key: 'frame', path: '/image-studio/frame', label: 'Add Frame' },
      { key: 'favicon', path: '/image-studio/favicon', label: 'Favicon & ICO' },
      { key: 'base64', path: '/image-studio/base64', label: 'Base64 & SVG' },
      { key: 'saved', path: '/image-studio/saved', label: 'Saved Images', requiresAuth: true },
    ],
  },
  render: () => renderImageStudio(),
}
