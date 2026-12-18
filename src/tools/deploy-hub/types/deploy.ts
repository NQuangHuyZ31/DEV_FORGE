export type DeployProvider = 'vercel' | 'netlify' | 'cloudflare_pages'

export interface DeployConnection {
  provider: DeployProvider
  connected: boolean
  account_username: string | null
  metadata: Record<string, unknown>
  updated_at?: string | null
}

export interface DeployProject {
  id: string
  name: string
  framework: string | null
  url: string | null
  updated_at: string | null
}

export interface DeploymentItem {
  id: string
  status: string
  target: string
  branch: string
  commit_message: string
  commit_sha: string
  url: string | null
  created_at: string | null
}

export interface DeploymentsPage {
  items: DeploymentItem[]
  next_cursor: string | null
  has_more: boolean
}

export interface DeployLogLine {
  timestamp: string
  level: 'info' | 'warn' | 'error'
  message: string
}

export interface DeployEnvVar {
  id: string
  key: string
  value: string | null
  masked: boolean
  targets: string[]
}

export interface ConnectDeployPayload {
  provider: DeployProvider
  credentials: { token: string }
  config: {
    team_id?: string
    account_id?: string
  }
}
