import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  GitHubBranch,
  GitHubCommitItem,
  GitHubPullItem,
  GitHubRepoInfo,
  GitHubUserRepo,
  GitHubWorkflowRun,
} from '../providers/github/types'
import {
  fetchGitHubBranchCommits,
  fetchGitHubRepository,
  fetchGitHubUserRepos,
  fetchMoreGitHubCommits,
  fetchMoreGitHubPulls,
} from './githubThunks'

export interface GitHubState {
  repoInput: string
  userRepos: GitHubUserRepo[]
  reposLoading: boolean
  repoInfo: GitHubRepoInfo | null
  branches: GitHubBranch[]
  activeBranch: string
  commits: GitHubCommitItem[]
  commitPage: number
  commitPerPage: number
  hasMoreCommits: boolean
  loadingMore: boolean
  pulls: GitHubPullItem[]
  pullPage: number
  hasMorePulls: boolean
  loadingMorePulls: boolean
  runs: GitHubWorkflowRun[]
  loading: boolean
  error: string | null
}

const initialState: GitHubState = {
  repoInput: '',
  userRepos: [],
  reposLoading: false,
  repoInfo: null,
  branches: [],
  activeBranch: 'main',
  commits: [],
  commitPage: 1,
  commitPerPage: 25,
  hasMoreCommits: false,
  loadingMore: false,
  pulls: [],
  pullPage: 1,
  hasMorePulls: false,
  loadingMorePulls: false,
  runs: [],
  loading: false,
  error: null,
}

export const githubSlice = createSlice({
  name: 'github',
  initialState,
  reducers: {
    setGitHubRepoInput(state, action: PayloadAction<string>) {
      state.repoInput = action.payload
    },
    setGitHubError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    clearGitHubUserRepos(state) {
      state.userRepos = []
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGitHubUserRepos.pending, (state) => { state.reposLoading = true })
      .addCase(fetchGitHubUserRepos.fulfilled, (state, action) => {
        state.reposLoading = false
        state.userRepos = action.payload
        if (!state.repoInput && action.payload[0]) state.repoInput = action.payload[0].full_name
      })
      .addCase(fetchGitHubUserRepos.rejected, (state) => { state.reposLoading = false })
      .addCase(fetchGitHubRepository.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchGitHubRepository.fulfilled, (state, action) => {
        state.loading = false
        state.repoInput = action.payload.slug
        state.repoInfo = action.payload.repoInfo
        state.branches = action.payload.branches
        state.activeBranch = action.payload.activeBranch
        state.pulls = action.payload.pulls
        state.pullPage = 1
        state.hasMorePulls = action.payload.pulls.length >= 50
        state.runs = action.payload.runs
        state.commits = action.payload.commits
        state.commitPage = 1
        state.hasMoreCommits = action.payload.commits.length >= action.payload.perPage
      })
      .addCase(fetchGitHubRepository.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? 'Failed to load GitHub repository'
      })
      .addCase(fetchGitHubBranchCommits.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchGitHubBranchCommits.fulfilled, (state, action) => {
        state.loading = false
        state.activeBranch = action.payload.branch
        state.commitPerPage = action.payload.perPage
        state.commits = action.payload.commits
        state.commitPage = 1
        state.hasMoreCommits = action.payload.commits.length >= action.payload.perPage
      })
      .addCase(fetchGitHubBranchCommits.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? 'Failed to load commits'
      })
      .addCase(fetchMoreGitHubCommits.pending, (state) => { state.loadingMore = true })
      .addCase(fetchMoreGitHubCommits.fulfilled, (state, action) => {
        state.loadingMore = false
        const seen = new Set(state.commits.map((c) => c.sha))
        state.commits.push(...action.payload.commits.filter((c) => !seen.has(c.sha)))
        state.commitPage = action.payload.page
        state.hasMoreCommits = action.payload.commits.length >= action.payload.perPage
      })
      .addCase(fetchMoreGitHubCommits.rejected, (state, action) => {
        state.loadingMore = false
        state.error = action.payload ?? 'Failed to load more commits'
      })
      .addCase(fetchMoreGitHubPulls.pending, (state) => { state.loadingMorePulls = true })
      .addCase(fetchMoreGitHubPulls.fulfilled, (state, action) => {
        state.loadingMorePulls = false
        const seen = new Set(state.pulls.map((p) => p.number))
        state.pulls.push(...action.payload.pulls.filter((p) => !seen.has(p.number)))
        state.pullPage = action.payload.page
        state.hasMorePulls = action.payload.pulls.length >= 50
      })
      .addCase(fetchMoreGitHubPulls.rejected, (state, action) => {
        state.loadingMorePulls = false
        state.error = action.payload ?? 'Failed to load more pull requests'
      })
  },
})

export const { setGitHubRepoInput, setGitHubError, clearGitHubUserRepos } = githubSlice.actions
export const githubReducer = githubSlice.reducer

import { rootReducer } from '@/core/store/store'
rootReducer.inject(githubSlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    github: GitHubState
  }
}
