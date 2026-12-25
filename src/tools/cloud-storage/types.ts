export type CloudStorageProvider = 'aws_s3' | 'cloudinary' | 'google_drive'

export interface CloudConnection {
  provider: string
  connected: boolean
  account_username: string | null
  metadata: Record<string, unknown>
  updated_at?: string
}

export interface ConnectCloudPayload {
  credentials: Record<string, string>
  config: Record<string, string>
}

export interface CloudFolderItem {
  name: string
  path: string
}

export interface CloudRemoteFile {
  object_key: string
  name: string
  url: string
  size_bytes: number
  mime_type: string
  updated_at: string | null
}

export interface CloudBrowseResult {
  folder: string
  folders: CloudFolderItem[]
  files: CloudRemoteFile[]
}

export interface CloudTransferResult {
  transferred: number
  failed: number
  mode: 'copy' | 'move'
  errors?: string[]
}

export interface CloudSyncResult {
  copied: number
  skipped: number
  failed: number
  total_source: number
  errors?: string[]
}

export interface CloudStorageStats {
  provider: CloudStorageProvider
  account_label: string
  used_bytes: number
  quota_bytes: number | null
  file_count: number | null
  truncated: boolean
  next_cursor: string | null
  details: Record<string, unknown>
  files: CloudRemoteFile[]
}
