import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { useAuth } from '@/core/hooks/useAuth'
import { integrationsApi } from '../../services/integrationsApi'
import type { IntegrationConnection, PinnedIntegrationResource } from '../../types/integration'
import { githubApi } from './githubApi'
import type { GitHubBranch, GitHubCommitItem, GitHubPullItem, GitHubRepoInfo, GitHubWorkflowRun } from './types'

export function parseRepoSlug(slug: string): { owner: string; repo: string } | null {
  const parts = slug.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').split('/').filter(Boolean)
  if (parts.length < 2) return null
  return { owner: parts[0], repo: parts[1] }
}

function extractApiError(err: unknown, fallback: string): string {
  if (isAxiosError<{ message?: string }>(err)) return err.response?.data?.message || fallback
  return err instanceof Error ? err.message : fallback
}

export function useGitHubCockpit() {
  const { user } = useAuth()
  const [repoInput, setRepoInput] = useState('NQuangHuyZ31/DEV_FORGE')
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | null>(null)
  const [branches, setBranches] = useState<GitHubBranch[]>([])
  const [activeBranch, setActiveBranch] = useState('main')
  const [commits, setCommits] = useState<GitHubCommitItem[]>([])
  const [commitPage, setCommitPage] = useState(1)
  const [commitPerPage, setCommitPerPage] = useState<number>(25)
  const [hasMoreCommits, setHasMoreCommits] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [pulls, setPulls] = useState<GitHubPullItem[]>([])
  const [runs, setRuns] = useState<GitHubWorkflowRun[]>([])
  const [connection, setConnection] = useState<IntegrationConnection | null>(null)
  const [pinnedRepos, setPinnedRepos] = useState<PinnedIntegrationResource[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshStatus = useCallback(async () => {
    if (!user) return
    try {
      const status = await integrationsApi.getStatus('github')
      setConnection(status.connections.find((c) => c.provider === 'github') ?? null)
      setPinnedRepos(status.pinned_resources)
    } catch { /* ignore */ }
  }, [user])

  useEffect(() => {
    if (!user) return
    let active = true
    void integrationsApi.getStatus('github')
      .then((status) => {
        if (!active) return
        setConnection(status.connections.find((c) => c.provider === 'github') ?? null)
        setPinnedRepos(status.pinned_resources)
      })
      .catch(() => { /* ignore */ })
    return () => { active = false }
  }, [user])

  const loadCommitsForBranch = useCallback(async (slug: string, branch: string, perPage = commitPerPage) => {
    const parsed = parseRepoSlug(slug)
    if (!parsed) return
    setLoading(true); setError(null)
    try {
      setActiveBranch(branch)
      setCommitPerPage(perPage)
      const list = await githubApi.getCommits(parsed.owner, parsed.repo, branch, 1, perPage)
      setCommits(list); setCommitPage(1); setHasMoreCommits(list.length >= perPage)
    } catch (err) {
      setError(extractApiError(err, 'Failed to load commits'))
    } finally { setLoading(false) }
  }, [commitPerPage])

  const loadMoreCommits = useCallback(async () => {
    const parsed = parseRepoSlug(repoInput)
    if (!parsed || loadingMore || !hasMoreCommits) return
    setLoadingMore(true)
    try {
      const nextPage = commitPage + 1
      const more = await githubApi.getCommits(parsed.owner, parsed.repo, activeBranch, nextPage, commitPerPage)
      setCommits((prev) => {
        const seen = new Set(prev.map((c) => c.sha))
        return [...prev, ...more.filter((c) => !seen.has(c.sha))]
      })
      setCommitPage(nextPage)
      setHasMoreCommits(more.length >= commitPerPage)
    } catch (err) {
      setError(extractApiError(err, 'Failed to load more commits'))
    } finally { setLoadingMore(false) }
  }, [activeBranch, commitPage, commitPerPage, hasMoreCommits, loadingMore, repoInput])

  const loadRepository = useCallback(async (slug = repoInput) => {
    const parsed = parseRepoSlug(slug)
    if (!parsed) { setError('Enter repository as owner/repo'); return }
    setRepoInput(`${parsed.owner}/${parsed.repo}`)
    setLoading(true); setError(null)
    try {
      const [brRes, prRes] = await Promise.all([
        githubApi.getBranches(parsed.owner, parsed.repo),
        githubApi.getPullsAndActions(parsed.owner, parsed.repo, 'open'),
      ])
      setRepoInfo(brRes.repo)
      setBranches(brRes.branches)
      const def = brRes.repo.default_branch || brRes.branches[0]?.name || 'main'
      setActiveBranch(def)
      setPulls(prRes.pulls)
      setRuns(prRes.workflow_runs)
      const list = await githubApi.getCommits(parsed.owner, parsed.repo, def, 1, commitPerPage)
      setCommits(list); setCommitPage(1); setHasMoreCommits(list.length >= commitPerPage)
    } catch (err) {
      setError(extractApiError(err, 'Failed to load GitHub repository'))
    } finally { setLoading(false) }
  }, [commitPerPage, repoInput])

  return {
    user, repoInput, setRepoInput, repoInfo, branches, activeBranch, commits, pulls, runs,
    connection: user ? connection : null,
    pinnedRepos: user ? pinnedRepos : [],
    commitPerPage, hasMoreCommits, loadingMore,
    loading, error, refreshStatus, loadRepository, loadCommitsForBranch, loadMoreCommits,
  }
}
