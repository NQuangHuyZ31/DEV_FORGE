<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Providers\GitHub;

use App\Models\User;
use Modules\Integrations\Services\IntegrationRegistryService;
use RuntimeException;

class GitHubWorkspaceService
{
    public function __construct(
        private readonly IntegrationRegistryService $registry,
        private readonly GitHubApiService $api,
    ) {}

    /** @return array<int, array<string, mixed>> */
    public function getUserRepos(User $user): array
    {
        $token = $this->requireToken($user);
        $items = $this->api->listUserRepos($token);

        return array_map(static fn (array $r): array => [
            'full_name' => $r['full_name'] ?? '',
            'name' => $r['name'] ?? '',
            'private' => (bool) ($r['private'] ?? false),
            'default_branch' => $r['default_branch'] ?? 'main',
            'html_url' => $r['html_url'] ?? '',
        ], $items);
    }

    /** @return array<string, mixed> */
    public function getBranchesOverview(User $user, string $owner, string $repo): array
    {
        $token = $this->requireToken($user);
        $repoInfo = $this->api->getRepo($owner, $repo, $token);
        $defaultBranch = (string) ($repoInfo['default_branch'] ?? 'main');
        $branches = $this->api->listBranches($owner, $repo, $token);

        $mapped = array_map(static fn (array $b): array => [
            'name' => $b['name'] ?? '',
            'protected' => (bool) ($b['protected'] ?? false),
            'sha' => $b['commit']['sha'] ?? '',
            'is_default' => ($b['name'] ?? '') === $defaultBranch,
        ], $branches);

        return [
            'repo' => [
                'full_name' => $repoInfo['full_name'] ?? "{$owner}/{$repo}",
                'default_branch' => $defaultBranch,
                'private' => (bool) ($repoInfo['private'] ?? false),
                'html_url' => $repoInfo['html_url'] ?? '',
            ],
            'branches' => $mapped,
            'authenticated' => true,
        ];
    }

    /** @return array<int, array<string, mixed>> */
    public function getCommits(User $user, string $owner, string $repo, string $branch, int $perPage = 25, int $page = 1): array
    {
        $token = $this->requireToken($user);
        $items = $this->api->listCommits($owner, $repo, $branch, $perPage, $page, $token);

        return array_map(static fn (array $c): array => [
            'sha' => $c['sha'] ?? '',
            'short_sha' => substr((string) ($c['sha'] ?? ''), 0, 7),
            'message' => $c['commit']['message'] ?? '',
            'author_name' => $c['commit']['author']['name'] ?? ($c['author']['login'] ?? 'Unknown'),
            'author_avatar' => $c['author']['avatar_url'] ?? null,
            'date' => $c['commit']['author']['date'] ?? '',
            'html_url' => $c['html_url'] ?? '',
        ], $items);
    }

    /** @return array<string, mixed> */
    public function getCommitDetail(User $user, string $owner, string $repo, string $sha): array
    {
        $token = $this->requireToken($user);
        $c = $this->api->getCommitDetail($owner, $repo, $sha, $token);
        $files = array_map(static fn (array $f): array => [
            'filename' => $f['filename'] ?? '',
            'status' => $f['status'] ?? 'modified',
            'additions' => (int) ($f['additions'] ?? 0),
            'deletions' => (int) ($f['deletions'] ?? 0),
            'patch' => $f['patch'] ?? null,
        ], (array) ($c['files'] ?? []));

        return [
            'sha' => $c['sha'] ?? $sha,
            'message' => $c['commit']['message'] ?? '',
            'author_name' => $c['commit']['author']['name'] ?? 'Unknown',
            'date' => $c['commit']['author']['date'] ?? '',
            'stats' => $c['stats'] ?? ['additions' => 0, 'deletions' => 0, 'total' => 0],
            'files' => $files,
        ];
    }

    /** @return array<string, mixed> */
    public function getPullsAndActions(User $user, string $owner, string $repo, string $state = 'all', int $perPage = 50, int $page = 1): array
    {
        $token = $this->requireToken($user);
        $pulls = array_map(static fn (array $p): array => [
            'number' => (int) ($p['number'] ?? 0),
            'title' => $p['title'] ?? '',
            'state' => $p['state'] ?? 'open',
            'merged' => ! empty($p['merged_at']),
            'user' => $p['user']['login'] ?? 'unknown',
            'head_ref' => $p['head']['ref'] ?? '',
            'base_ref' => $p['base']['ref'] ?? '',
            'created_at' => $p['created_at'] ?? '',
            'html_url' => $p['html_url'] ?? '',
        ], $this->api->listPulls($owner, $repo, $state, $perPage, $page, $token));

        $openCount = count(array_filter($pulls, static fn (array $p): bool => $p['state'] === 'open'));
        $closedCount = count($pulls) - $openCount;

        $runsRaw = $this->api->listWorkflowRuns($owner, $repo, $token);
        $runs = array_map(static fn (array $r): array => [
            'id' => (int) ($r['id'] ?? 0),
            'name' => $r['name'] ?? '',
            'head_branch' => $r['head_branch'] ?? '',
            'status' => $r['status'] ?? '',
            'conclusion' => $r['conclusion'] ?? null,
            'created_at' => $r['created_at'] ?? '',
            'html_url' => $r['html_url'] ?? '',
        ], (array) ($runsRaw['workflow_runs'] ?? []));

        return [
            'pulls' => $pulls,
            'pull_counts' => ['open' => $openCount, 'closed' => $closedCount],
            'workflow_runs' => $runs,
        ];
    }

    private function requireToken(User $user): string
    {
        $token = $this->registry->getDecryptedToken($user, 'github');
        if ($token === null || $token === '') {
            throw new RuntimeException('GitHub integration is required. Please connect your GitHub token first.', 403);
        }

        return $token;
    }
}
