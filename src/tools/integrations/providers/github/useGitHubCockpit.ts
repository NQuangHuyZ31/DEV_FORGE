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

  const loadCommitsForBranch = useCallback(async (slug: string, branch: string) => {
    const parsed = parseRepoSlug(slug)
    if (!parsed) return
    setLoading(true); setError(null)
    try {
      setActiveBranch(branch)
      setCommits(await githubApi.getCommits(parsed.owner, parsed.repo, branch))
    } catch (err) {
      setError(extractApiError(err, 'Failed to load commits'))
    } finally { setLoading(false) }
  }, [])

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
      setCommits(await githubApi.getCommits(parsed.owner, parsed.repo, def))
    } catch (err) {
      setError(extractApiError(err, 'Failed to load GitHub repository'))
    } finally { setLoading(false) }
  }, [repoInput])

  return {
    user, repoInput, setRepoInput, repoInfo, branches, activeBranch, commits, pulls, runs,
    connection: user ? connection : null,
    pinnedRepos: user ? pinnedRepos : [],
    loading, error, refreshStatus, loadRepository, loadCommitsForBranch,
  }
}
