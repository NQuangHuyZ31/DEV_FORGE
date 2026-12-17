export interface GitHubUserRepo {
  full_name: string
  name: string
  private: boolean
  default_branch: string
  html_url: string
}

export interface GitHubRepoInfo {
  full_name: string
  default_branch: string
  private: boolean
  html_url: string
}

export interface GitHubBranch {
  name: string
  protected: boolean
  sha: string
  is_default: boolean
}

export interface GitHubBranchesResponse {
  repo: GitHubRepoInfo
  branches: GitHubBranch[]
  authenticated: boolean
}

export interface GitHubCommitItem {
  sha: string
  short_sha: string
  message: string
  author_name: string
  author_avatar: string | null
  date: string
  html_url: string
}

export interface GitHubCommitFile {
  filename: string
  status: string
  additions: number
  deletions: number
  patch: string | null
}

export interface GitHubCommitDetail {
  sha: string
  message: string
  author_name: string
  date: string
  stats: { additions: number; deletions: number; total: number }
  files: GitHubCommitFile[]
}

export interface GitHubPullItem {
  number: number
  title: string
  state: string
  merged?: boolean
  user: string
  head_ref: string
  base_ref: string
  created_at: string
  html_url: string
}

export interface GitHubWorkflowRun {
  id: number
  name: string
  head_branch: string
  status: string
  conclusion: string | null
  created_at: string
  html_url: string
}

export interface GitHubPullsActionsResponse {
  pulls: GitHubPullItem[]
  pull_counts?: { open: number; closed: number }
  workflow_runs: GitHubWorkflowRun[]
}
