import type { CloudStorageProvider } from '../types'

export const CLOUD_PROVIDER_META: Record<CloudStorageProvider, { label: string }> = {
  aws_s3: { label: 'AWS S3' },
  cloudinary: { label: 'Cloudinary' },
  google_drive: { label: 'Google Drive' },
}

export const CLOUD_PROVIDER_KEYS = new Set<string>(Object.keys(CLOUD_PROVIDER_META))
