import { useCallback, useEffect } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { fetchIntegrationStatus } from '@/core/store/integrationThunks'
import {
  clearGitHubUserRepos,
  setGitHubError,
  setGitHubRepoInput,
} from '../../store/githubSlice'
import {
  fetchGitHubBranchCommits,
  fetchGitHubRepository,
  fetchGitHubUserRepos,
  fetchMoreGitHubCommits,
  fetchMoreGitHubPulls,
} from '../../store/githubThunks'

export function parseRepoSlug(slug: string): { owner: string; repo: string } | null {
  const parts = slug.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').split('/').filter(Boolean)
  if (parts.length < 2) return null
  return { owner: parts[0], repo: parts[1] }
}

export function useGitHubCockpit() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const gh = useAppSelector((s) => s.github)
  const connections = useAppSelector((s) => s.integrations.connections)
  const connection = connections.find((c) => c.provider === 'github') ?? null

  const repoInput = gh?.repoInput ?? ''
  const activeBranch = gh?.activeBranch ?? 'main'
  const commitPage = gh?.commitPage ?? 1
  const commitPerPage = gh?.commitPerPage ?? 25
  const hasMoreCommits = gh?.hasMoreCommits ?? false
  const loadingMore = gh?.loadingMore ?? false
  const pullPage = gh?.pullPage ?? 1
  const hasMorePulls = gh?.hasMorePulls ?? false
  const loadingMorePulls = gh?.loadingMorePulls ?? false

  const loadUserRepos = useCallback(async () => {
    await dispatch(fetchGitHubUserRepos())
  }, [dispatch])

  const refreshStatus = useCallback(async () => {
    if (!user) return
    const res = await dispatch(fetchIntegrationStatus(undefined))
    if (fetchIntegrationStatus.fulfilled.match(res)) {
      const hasGh = res.payload.connections.some((c) => c.provider === 'github')
      if (hasGh) await dispatch(fetchGitHubUserRepos())
      else dispatch(clearGitHubUserRepos())
    }
  }, [dispatch, user])

  useEffect(() => {
    if (!user) return
    void refreshStatus()
  }, [refreshStatus, user])

  const loadCommitsForBranch = useCallback(async (slug: string, branch: string, perPage = commitPerPage) => {
    const parsed = parseRepoSlug(slug)
    if (!parsed) return
    await dispatch(fetchGitHubBranchCommits({ owner: parsed.owner, repo: parsed.repo, branch, perPage }))
  }, [commitPerPage, dispatch])

  const loadMoreCommits = useCallback(async () => {
    const parsed = parseRepoSlug(repoInput)
    if (!parsed || loadingMore || !hasMoreCommits) return
    await dispatch(fetchMoreGitHubCommits({
      owner: parsed.owner, repo: parsed.repo, branch: activeBranch, page: commitPage + 1, perPage: commitPerPage,
    }))
  }, [activeBranch, commitPage, commitPerPage, dispatch, hasMoreCommits, loadingMore, repoInput])

  const loadMorePulls = useCallback(async () => {
    const parsed = parseRepoSlug(repoInput)
    if (!parsed || loadingMorePulls || !hasMorePulls) return
    await dispatch(fetchMoreGitHubPulls({ owner: parsed.owner, repo: parsed.repo, page: pullPage + 1 }))
  }, [dispatch, hasMorePulls, loadingMorePulls, pullPage, repoInput])

  const loadRepository = useCallback(async (slug = repoInput) => {
    const parsed = parseRepoSlug(slug)
    if (!parsed) {
      dispatch(setGitHubError('Select or enter a repository (owner/repo)'))
      return
    }
    await dispatch(fetchGitHubRepository({ owner: parsed.owner, repo: parsed.repo, perPage: commitPerPage }))
  }, [commitPerPage, dispatch, repoInput])

  return {
    user,
    repoInput,
    setRepoInput: (val: string) => dispatch(setGitHubRepoInput(val)),
    userRepos: gh?.userRepos ?? [],
    reposLoading: gh?.reposLoading ?? false,
    repoInfo: gh?.repoInfo ?? null,
    branches: gh?.branches ?? [],
    activeBranch,
    commits: gh?.commits ?? [],
    pulls: gh?.pulls ?? [],
    runs: gh?.runs ?? [],
    connection: user ? connection : null,
    connections: user ? connections : [],
    commitPerPage,
    hasMoreCommits,
    loadingMore,
    hasMorePulls,
    loadingMorePulls,
    loading: gh?.loading ?? false,
    error: gh?.error ?? null,
    refreshStatus,
    loadUserRepos,
    loadRepository,
    loadCommitsForBranch,
    loadMoreCommits,
    loadMorePulls,
  }
}
