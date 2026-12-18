<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Providers\GitHub;

use Illuminate\Http\Client\Response as HttpClientResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GitHubApiService
{
    /** @return array<string, mixed> */
    public function verifyToken(string $token): array
    {
        return $this->requestJson('GET', '/user', $token);
    }

    /** @return array<int, array<string, mixed>> */
    public function listUserRepos(string $token): array
    {
        return $this->requestJson('GET', '/user/repos', $token, [
            'sort' => 'updated',
            'per_page' => 100,
            'affiliation' => 'owner,collaborator,organization_member',
        ]);
    }

    /** @return array<string, mixed> */
    public function getRepo(string $owner, string $repo, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}", $token);
    }

    /** @return array<int, array<string, mixed>> */
    public function listBranches(string $owner, string $repo, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/branches", $token, ['per_page' => 50]);
    }

    /** @return array<string, mixed> */
    public function compareRefs(string $owner, string $repo, string $base, string $head, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/compare/{$base}...{$head}", $token);
    }

    /** @return array<int, array<string, mixed>> */
    public function listCommits(string $owner, string $repo, string $branch, int $perPage = 25, int $page = 1, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/commits", $token, [
            'sha' => $branch,
            'per_page' => min(100, max(1, $perPage)),
            'page' => max(1, $page),
        ]);
    }

    /** @return array<string, mixed> */
    public function getCommitDetail(string $owner, string $repo, string $sha, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/commits/{$sha}", $token);
    }

    /** @return array<int, array<string, mixed>> */
    public function listPulls(string $owner, string $repo, string $state = 'all', int $perPage = 50, int $page = 1, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/pulls", $token, [
            'state' => in_array($state, ['open', 'closed', 'all'], true) ? $state : 'all',
            'per_page' => min(100, max(1, $perPage)),
            'page' => max(1, $page),
        ]);
    }

    /** @return array<string, mixed> */
    public function listWorkflowRuns(string $owner, string $repo, ?string $token = null): array
    {
        return $this->requestJson('GET', "/repos/{$owner}/{$repo}/actions/runs", $token, ['per_page' => 20]);
    }

    /**
     * @param  array<string, scalar>  $query
     * @return array<mixed>
     */
    private function requestJson(string $method, string $path, ?string $token, array $query = []): array
    {
        $cacheKey = 'gh_api_'.sha1($method.'|'.$path.'|'.json_encode($query).'|'.($token ?? 'anon'));

        return Cache::remember($cacheKey, 60, function () use ($method, $path, $token, $query): array {
            $client = Http::baseUrl((string) config('integrations.github.base_url', 'https://api.github.com'))
                ->timeout((int) config('integrations.http_timeout', 15))
                ->withHeaders([
                    'Accept' => 'application/vnd.github+json',
                    'X-GitHub-Api-Version' => '2022-11-28',
                    'User-Agent' => 'DevForge-Cockpit',
                ]);

            if ($token !== null && $token !== '') {
                $client = $client->withToken($token);
            }

            /** @var HttpClientResponse $response */
            $response = $client->send($method, $path, $query !== [] ? ['query' => $query] : []);
            if ($response->failed()) {
                $msg = $response->json('message') ?: 'GitHub API request failed.';
                throw new RuntimeException((string) $msg, $response->status() >= 400 ? $response->status() : 502);
            }

            return (array) $response->json();
        });
    }
}
