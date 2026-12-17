import type {
  GitHubBranchesResponse,
  GitHubCommitDetail,
  GitHubCommitItem,
  GitHubPullsActionsResponse,
} from './types'

const GH_API = 'https://api.github.com'

async function ghPublicGet<T>(path: string): Promise<T> {
  const res = await fetch(`${GH_API}${path}`, { headers: { Accept: 'application/vnd.github+json' } })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string }
    throw new Error(body.message || `GitHub API error (${res.status})`)
  }
  return res.json() as Promise<T>
}

export const githubPublicFallback = {
  async getBranches(owner: string, repo: string): Promise<GitHubBranchesResponse> {
    const [info, branches] = await Promise.all([
      ghPublicGet<{ full_name: string; default_branch: string; private: boolean; html_url: string }>(`/repos/${owner}/${repo}`),
      ghPublicGet<Array<{ name: string; protected: boolean; commit: { sha: string } }>>(`/repos/${owner}/${repo}/branches?per_page=50`),
    ])
    return {
      repo: info,
      authenticated: false,
      branches: branches.map((b) => ({
        name: b.name,
        protected: Boolean(b.protected),
        sha: b.commit.sha,
        is_default: b.name === info.default_branch,
      })),
    }
  },

  async getCommits(owner: string, repo: string, branch: string): Promise<GitHubCommitItem[]> {
    const items = await ghPublicGet<Array<{
      sha: string
      html_url: string
      commit: { message: string; author: { name: string; date: string } }
      author?: { login?: string; avatar_url?: string }
    }>>(`/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=25`)

    return items.map((c) => ({
      sha: c.sha,
      short_sha: c.sha.slice(0, 7),
      message: c.commit.message,
      author_name: c.commit.author.name || c.author?.login || 'Unknown',
      author_avatar: c.author?.avatar_url ?? null,
      date: c.commit.author.date,
      html_url: c.html_url,
    }))
  },

  async getCommitDetail(owner: string, repo: string, sha: string): Promise<GitHubCommitDetail> {
    const c = await ghPublicGet<{
      sha: string
      commit: { message: string; author: { name: string; date: string } }
      stats?: { additions: number; deletions: number; total: number }
      files?: Array<{ filename: string; status: string; additions: number; deletions: number; patch?: string }>
    }>(`/repos/${owner}/${repo}/commits/${sha}`)
    return {
      sha: c.sha,
      message: c.commit.message,
      author_name: c.commit.author.name,
      date: c.commit.author.date,
      stats: c.stats ?? { additions: 0, deletions: 0, total: 0 },
      files: (c.files ?? []).map((f) => ({
        filename: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
        patch: f.patch ?? null,
      })),
    }
  },

  async getPullsAndActions(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<GitHubPullsActionsResponse> {
    const [pulls, runsRes] = await Promise.all([
      ghPublicGet<Array<{ number: number; title: string; state: string; user?: { login?: string }; head: { ref: string }; base: { ref: string }; created_at: string; html_url: string }>>(
        `/repos/${owner}/${repo}/pulls?state=${state}&per_page=30`,
      ),
      ghPublicGet<{ workflow_runs?: Array<{ id: number; name: string; head_branch: string; status: string; conclusion: string | null; created_at: string; html_url: string }> }>(
        `/repos/${owner}/${repo}/actions/runs?per_page=20`,
      ),
    ])
    return {
      pulls: pulls.map((p) => ({
        number: p.number, title: p.title, state: p.state, user: p.user?.login ?? 'unknown',
        head_ref: p.head.ref, base_ref: p.base.ref, created_at: p.created_at, html_url: p.html_url,
      })),
      workflow_runs: (runsRes.workflow_runs ?? []).map((r) => ({
        id: r.id, name: r.name, head_branch: r.head_branch, status: r.status,
        conclusion: r.conclusion, created_at: r.created_at, html_url: r.html_url,
      })),
    }
  },
}
