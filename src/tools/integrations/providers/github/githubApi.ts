import { isAxiosError } from 'axios'
import { authHttp } from '@/core/services/auth/authApi'
import { githubPublicFallback } from './githubPublicFallback'
import type {
  GitHubBranchesResponse,
  GitHubCommitDetail,
  GitHubCommitItem,
  GitHubPullsActionsResponse,
} from './types'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

function isBackendRateLimited(err: unknown): boolean {
  if (!isAxiosError<{ message?: string }>(err)) return false
  const status = err.response?.status
  const msg = (err.response?.data?.message ?? '').toLowerCase()
  return status === 429 || (status === 403 && msg.includes('rate limit'))
}

async function withPublicFallback<T>(primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await primary()
  } catch (err) {
    if (isBackendRateLimited(err)) return fallback()
    throw err
  }
}

export const githubApi = {
  getBranches(owner: string, repo: string): Promise<GitHubBranchesResponse> {
    return withPublicFallback(
      async () => (await authHttp.get<ApiEnvelope<GitHubBranchesResponse>>('/integrations/github/branches', { params: { owner, repo } })).data.data,
      () => githubPublicFallback.getBranches(owner, repo),
    )
  },

  getCommits(owner: string, repo: string, branch: string): Promise<GitHubCommitItem[]> {
    return withPublicFallback(
      async () => (await authHttp.get<ApiEnvelope<GitHubCommitItem[]>>('/integrations/github/commits', { params: { owner, repo, branch } })).data.data,
      () => githubPublicFallback.getCommits(owner, repo, branch),
    )
  },

  getCommitDetail(owner: string, repo: string, sha: string): Promise<GitHubCommitDetail> {
    return withPublicFallback(
      async () => (await authHttp.get<ApiEnvelope<GitHubCommitDetail>>('/integrations/github/commit', { params: { owner, repo, sha } })).data.data,
      () => githubPublicFallback.getCommitDetail(owner, repo, sha),
    )
  },

  getPullsAndActions(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<GitHubPullsActionsResponse> {
    return withPublicFallback(
      async () => (await authHttp.get<ApiEnvelope<GitHubPullsActionsResponse>>('/integrations/github/pulls', { params: { owner, repo, state } })).data.data,
      () => githubPublicFallback.getPullsAndActions(owner, repo, state),
    )
  },
}
