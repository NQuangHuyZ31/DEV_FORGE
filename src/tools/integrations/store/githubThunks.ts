import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { githubApi } from '../providers/github/githubApi'
import type {
  GitHubBranch,
  GitHubCommitItem,
  GitHubPullItem,
  GitHubRepoInfo,
  GitHubUserRepo,
  GitHubWorkflowRun,
} from '../providers/github/types'

export const fetchGitHubUserRepos = createAsyncThunk<
  GitHubUserRepo[],
  void,
  { rejectValue: string }
>('github/fetchUserRepos', async (_, { rejectWithValue }) => {
  try {
    return await githubApi.getUserRepos()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load repositories'))
  }
})

export const fetchGitHubRepository = createAsyncThunk<
  {
    slug: string
    repoInfo: GitHubRepoInfo
    branches: GitHubBranch[]
    activeBranch: string
    pulls: GitHubPullItem[]
    runs: GitHubWorkflowRun[]
    commits: GitHubCommitItem[]
    perPage: number
  },
  { owner: string; repo: string; perPage: number },
  { rejectValue: string }
>('github/fetchRepository', async ({ owner, repo, perPage }, { rejectWithValue }) => {
  try {
    const [brRes, prRes] = await Promise.all([
      githubApi.getBranches(owner, repo),
      githubApi.getPullsAndActions(owner, repo, 'all', 1, 50),
    ])
    const activeBranch = brRes.repo.default_branch || brRes.branches[0]?.name || 'main'
    const commits = await githubApi.getCommits(owner, repo, activeBranch, 1, perPage)
    return {
      slug: `${owner}/${repo}`,
      repoInfo: brRes.repo,
      branches: brRes.branches,
      activeBranch,
      pulls: prRes.pulls,
      runs: prRes.workflow_runs,
      commits,
      perPage,
    }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load GitHub repository'))
  }
})

export const fetchGitHubBranchCommits = createAsyncThunk<
  { branch: string; commits: GitHubCommitItem[]; perPage: number },
  { owner: string; repo: string; branch: string; perPage: number },
  { rejectValue: string }
>('github/fetchBranchCommits', async ({ owner, repo, branch, perPage }, { rejectWithValue }) => {
  try {
    const commits = await githubApi.getCommits(owner, repo, branch, 1, perPage)
    return { branch, commits, perPage }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load commits'))
  }
})

export const fetchMoreGitHubCommits = createAsyncThunk<
  { commits: GitHubCommitItem[]; page: number; perPage: number },
  { owner: string; repo: string; branch: string; page: number; perPage: number },
  { rejectValue: string }
>('github/fetchMoreCommits', async ({ owner, repo, branch, page, perPage }, { rejectWithValue }) => {
  try {
    const commits = await githubApi.getCommits(owner, repo, branch, page, perPage)
    return { commits, page, perPage }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load more commits'))
  }
})

export const fetchMoreGitHubPulls = createAsyncThunk<
  { pulls: GitHubPullItem[]; page: number },
  { owner: string; repo: string; page: number },
  { rejectValue: string }
>('github/fetchMorePulls', async ({ owner, repo, page }, { rejectWithValue }) => {
  try {
    const res = await githubApi.getPullsAndActions(owner, repo, 'all', page, 50)
    return { pulls: res.pulls, page }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load more pull requests'))
  }
})
