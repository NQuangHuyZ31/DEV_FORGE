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

export interface DeployDomain {
  name: string
  type: 'primary' | 'custom' | 'alias' | 'subdomain' | string
  verified: boolean
  ssl: boolean | null
  redirect: string | null
}

export interface DeployProjectSettings {
  id: string
  name: string
  framework: string | null
  node_version: string | null
  build_command: string | null
  install_command: string | null
  output_directory: string | null
  root_directory: string | null
  production_branch: string | null
  repo: string | null
  primary_url: string | null
  created_at: string | null
  updated_at: string | null
  domains: DeployDomain[]
}

export interface DeployUsageMetric {
  key: string
  label: string
  used: number | null
  limit: number | null
  unit: 'bytes' | 'minutes' | 'count' | string
  note: string | null
}

export interface DeployUsage {
  provider: DeployProvider
  plan: string | null
  account_name: string | null
  metrics: DeployUsageMetric[]
  note: string | null
}

export interface DeployDeleteResult {
  deleted: string[]
  failed: Array<{ id: string; error: string }>
}

export interface GitHubRepoOption {
  full_name: string
  name: string
  private: boolean
  default_branch: string
  html_url: string
}

export interface CreateDeployProjectPayload {
  provider: DeployProvider
  name: string
  repo: string
  branch: string
  framework?: string
  build_command?: string
  install_command?: string
  output_directory?: string
  root_directory?: string
  env_vars?: Array<{ key: string; value: string; targets?: string[] }>
}

export interface CreateDeployProjectResult {
  project_id: string
  project_name: string
  deployment_id: string | null
  status: string
  url: string | null
}

export interface UpdateDeploySettingsPayload {
  provider: DeployProvider; project_id: string; framework?: string | null; build_command?: string | null
  install_command?: string | null; output_directory?: string | null; root_directory?: string | null
}

export interface SaveDeployEnvPayload {
  provider: DeployProvider; project_id: string; env_id?: string; key: string; value: string; targets: string[]
}
