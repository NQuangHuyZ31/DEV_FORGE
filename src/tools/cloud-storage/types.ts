export type CloudStorageProvider = 'aws_s3' | 'cloudinary'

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
