import { authHttp } from '@/core/services/auth/authApi'
import type {
  GitHubBranchesResponse,
  GitHubCommitDetail,
  GitHubCommitItem,
  GitHubPullsActionsResponse,
  GitHubUserRepo,
} from './types'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const githubApi = {
  async getUserRepos(): Promise<GitHubUserRepo[]> {
    const res = await authHttp.get<ApiEnvelope<GitHubUserRepo[]>>('/integrations/github/repos')
    return res.data.data
  },

  async getBranches(owner: string, repo: string): Promise<GitHubBranchesResponse> {
    const res = await authHttp.get<ApiEnvelope<GitHubBranchesResponse>>('/integrations/github/branches', { params: { owner, repo } })
    return res.data.data
  },

  async getCommits(owner: string, repo: string, branch: string, page = 1, perPage = 25): Promise<GitHubCommitItem[]> {
    const res = await authHttp.get<ApiEnvelope<GitHubCommitItem[]>>('/integrations/github/commits', {
      params: { owner, repo, branch, page, per_page: perPage },
    })
    return res.data.data
  },

  async getCommitDetail(owner: string, repo: string, sha: string): Promise<GitHubCommitDetail> {
    const res = await authHttp.get<ApiEnvelope<GitHubCommitDetail>>('/integrations/github/commit', { params: { owner, repo, sha } })
    return res.data.data
  },

  async getPullsAndActions(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'all', page = 1, perPage = 50): Promise<GitHubPullsActionsResponse> {
    const res = await authHttp.get<ApiEnvelope<GitHubPullsActionsResponse>>('/integrations/github/pulls', {
      params: { owner, repo, state, page, per_page: perPage },
    })
    return res.data.data
  },
}
