import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderCloudStorage = createLazyRenderer(() =>
  import('./CloudStorageTool').then((m) => m.CloudStorageTool),
)

export const cloudStorageRoute: ToolRouteModule = {
  metadata: {
    id: 'cloud-storage',
    path: '/cloud-storage',
    code: 'I-02',
    name: 'Cloud Storage',
    shortName: 'Cloud Storage',
    description: 'Connect AWS S3 (or R2/MinIO) and Cloudinary using encrypted credentials for direct browser image uploads.',
    category: 'integrations',
    icon: 'CloudOutlined',
    tags: ['cloud', 's3', 'aws', 'cloudinary', 'storage', 'upload', 'integrations'],
    badge: 'New',
  },
  render: () => renderCloudStorage(),
}
