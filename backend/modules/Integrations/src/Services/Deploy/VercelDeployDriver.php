<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class VercelDeployDriver implements DeployDriverInterface
{
    public function provider(): string
    {
        return 'vercel';
    }

    public function verify(array $credentials, array $config = []): array
    {
        $res = $this->client($credentials)->get('/v2/user');
        if ($res->failed()) {
            throw new RuntimeException('Invalid Vercel token or insufficient permissions.', 422);
        }

        $user = $res->json('user') ?? [];
        $label = (string) ($user['username'] ?? $user['email'] ?? 'Vercel');
        $teamId = trim((string) ($config['team_id'] ?? ''));

        return [
            'account_label' => $teamId !== '' ? "{$label} ({$teamId})" : $label,
            'metadata' => [
                'team_id' => $teamId !== '' ? $teamId : null,
                'email' => $user['email'] ?? null,
            ],
        ];
    }

    public function listProjects(array $credentials, array $config = []): array
    {
        $res = $this->client($credentials)->get('/v9/projects', $this->teamQuery($config, ['limit' => 50]));
        $this->assertOk($res->successful(), 'Failed to load Vercel projects.');

        return collect($res->json('projects') ?? [])->map(fn (array $p): array => [
            'id' => (string) ($p['id'] ?? $p['name']),
            'name' => (string) ($p['name'] ?? ''),
            'framework' => $p['framework'] ?? null,
            'url' => isset($p['latestDeployments'][0]['url']) ? 'https://'.$p['latestDeployments'][0]['url'] : null,
            'updated_at' => isset($p['updatedAt']) ? date('c', (int) ($p['updatedAt'] / 1000)) : null,
        ])->values()->all();
    }

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null): array
    {
        $query = [
            'projectId' => $projectId,
            'limit' => 20,
        ];
        if ($cursor !== null && $cursor !== '' && ctype_digit($cursor)) {
            $query['until'] = (int) $cursor;
        }

        $res = $this->client($credentials)->get('/v6/deployments', $this->teamQuery($config, $query));
        $this->assertOk($res->successful(), 'Failed to load Vercel deployments.');

        $items = collect($res->json('deployments') ?? [])->map(function (array $d): array {
            $meta = (array) ($d['meta'] ?? []);
            $created = isset($d['created']) ? (int) ($d['created'] / 1000) : null;

            return [
                'id' => (string) ($d['uid'] ?? $d['id'] ?? ''),
                'status' => strtolower((string) ($d['readyState'] ?? $d['state'] ?? 'unknown')),
                'target' => (string) ($d['target'] ?? 'preview'),
                'branch' => (string) ($meta['githubCommitRef'] ?? $meta['gitlabCommitRef'] ?? ''),
                'commit_message' => (string) ($meta['githubCommitMessage'] ?? ''),
                'commit_sha' => substr((string) ($meta['githubCommitSha'] ?? ''), 0, 7),
                'url' => isset($d['url']) ? 'https://'.$d['url'] : null,
                'created_at' => $created ? date('c', $created) : null,
            ];
        })->values()->all();

        $next = $res->json('pagination.next');
        $nextCursor = $next !== null && $next !== '' ? (string) $next : null;

        return [
            'items' => $items,
            'next_cursor' => $nextCursor,
            'has_more' => $nextCursor !== null,
        ];
    }

    public function getDeploymentLogs(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $res = $this->client($credentials)->get(
            '/v2/deployments/'.rawurlencode($deploymentId).'/events',
            $this->teamQuery($config),
        );
        $this->assertOk($res->successful(), 'Failed to load Vercel build logs.');

        $events = $res->json();
        if (! is_array($events)) {
            return [];
        }

        return collect($events)->map(function (array $ev): array {
            $type = strtolower((string) ($ev['type'] ?? 'info'));
            $level = str_contains($type, 'err') || str_contains($type, 'fatal') ? 'error' : (str_contains($type, 'warn') ? 'warn' : 'info');
            $ts = isset($ev['created']) ? date('H:i:s', (int) ($ev['created'] / 1000)) : '';

            return [
                'timestamp' => $ts,
                'level' => $level,
                'message' => (string) ($ev['payload']['text'] ?? $ev['text'] ?? ''),
            ];
        })->filter(fn (array $row): bool => $row['message'] !== '')->values()->all();
    }

    public function redeploy(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $res = $this->client($credentials)->post(
            '/v13/deployments'.$this->teamSuffix($config),
            [
                'name' => $projectId,
                'deploymentId' => $deploymentId,
                'target' => 'production',
            ],
        );
        $this->assertOk($res->successful(), 'Failed to trigger Vercel redeploy.');

        return [
            'id' => (string) ($res->json('id') ?? $deploymentId),
            'status' => strtolower((string) ($res->json('readyState') ?? 'queued')),
            'url' => $res->json('url') ? 'https://'.$res->json('url') : null,
        ];
    }

    public function listEnvVars(array $credentials, array $config, string $projectId): array
    {
        $res = $this->client($credentials)->get('/v9/projects/'.rawurlencode($projectId).'/env', $this->teamQuery($config));
        $this->assertOk($res->successful(), 'Failed to load Vercel environment variables.');

        return collect($res->json('envs') ?? [])->map(fn (array $env): array => [
            'id' => (string) ($env['id'] ?? $env['key']),
            'key' => (string) ($env['key'] ?? ''),
            'value' => $env['value'] ?? null,
            'masked' => ($env['type'] ?? '') === 'secret' || ($env['value'] ?? null) === null,
            'targets' => array_values((array) ($env['target'] ?? ['production'])),
        ])->values()->all();
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return Http::baseUrl((string) config('integrations.deploy.vercel_base_url', 'https://api.vercel.com'))
            ->withToken((string) ($credentials['token'] ?? ''))
            ->acceptJson()
            ->timeout((int) config('integrations.http_timeout', 15));
    }

    /**
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    private function teamQuery(array $config, array $extra = []): array
    {
        $teamId = trim((string) ($config['team_id'] ?? ''));
        if ($teamId !== '') {
            $extra['teamId'] = $teamId;
        }

        return $extra;
    }

    /** @param array<string, mixed> $config */
    private function teamSuffix(array $config): string
    {
        $teamId = trim((string) ($config['team_id'] ?? ''));

        return $teamId !== '' ? '?teamId='.urlencode($teamId) : '';
    }

    private function assertOk(bool $ok, string $message): void
    {
        if (! $ok) {
            throw new RuntimeException($message, 422);
        }
    }
}
