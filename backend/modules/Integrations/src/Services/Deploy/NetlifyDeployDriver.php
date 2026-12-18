<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class NetlifyDeployDriver implements DeployDriverInterface
{
    public function provider(): string
    {
        return 'netlify';
    }

    public function verify(array $credentials, array $config = []): array
    {
        $res = $this->client($credentials)->get('/user');
        if ($res->failed()) {
            throw new RuntimeException('Invalid Netlify personal access token.', 422);
        }

        $label = (string) ($res->json('email') ?? $res->json('full_name') ?? $res->json('slug') ?? 'Netlify');

        return [
            'account_label' => $label,
            'metadata' => [
                'slug' => $res->json('slug'),
                'email' => $res->json('email'),
            ],
        ];
    }

    public function listProjects(array $credentials, array $config = []): array
    {
        $res = $this->client($credentials)->get('/sites', ['per_page' => 50]);
        $this->assertOk($res->successful(), 'Failed to load Netlify sites.');

        return collect($res->json() ?? [])->map(fn (array $s): array => [
            'id' => (string) ($s['id'] ?? ''),
            'name' => (string) ($s['name'] ?? ''),
            'framework' => $s['build_settings']['framework'] ?? null,
            'url' => $s['ssl_url'] ?? $s['url'] ?? null,
            'updated_at' => $s['updated_at'] ?? null,
        ])->values()->all();
    }

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null): array
    {
        $page = max(1, (int) ($cursor ?? 1));
        $res = $this->client($credentials)->get('/sites/'.rawurlencode($projectId).'/deploys', [
            'per_page' => 20,
            'page' => $page,
        ]);
        $this->assertOk($res->successful(), 'Failed to load Netlify deployments.');

        $items = collect($res->json() ?? [])->map(fn (array $d): array => [
            'id' => (string) ($d['id'] ?? ''),
            'status' => strtolower((string) ($d['state'] ?? 'unknown')),
            'target' => (string) ($d['context'] ?? 'production'),
            'branch' => (string) ($d['branch'] ?? ''),
            'commit_message' => (string) ($d['title'] ?? ''),
            'commit_sha' => substr((string) ($d['commit_ref'] ?? ''), 0, 7),
            'url' => $d['deploy_ssl_url'] ?? $d['ssl_url'] ?? null,
            'created_at' => $d['created_at'] ?? null,
        ])->values()->all();

        $hasMore = count($items) === 20;

        return [
            'items' => $items,
            'next_cursor' => $hasMore ? (string) ($page + 1) : null,
            'has_more' => $hasMore,
        ];
    }

    public function getDeploymentLogs(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $res = $this->client($credentials)->get('/deploys/'.rawurlencode($deploymentId));
        $this->assertOk($res->successful(), 'Failed to load Netlify deploy details.');

        $lines = [];
        $errorMessage = $res->json('error_message');
        if (is_string($errorMessage) && $errorMessage !== '') {
            $lines[] = ['timestamp' => '', 'level' => 'error', 'message' => $errorMessage];
        }

        foreach ((array) ($res->json('summary.messages') ?? []) as $msg) {
            if (! is_array($msg)) {
                continue;
            }
            $type = strtolower((string) ($msg['type'] ?? 'info'));
            $lines[] = [
                'timestamp' => '',
                'level' => str_contains($type, 'err') ? 'error' : (str_contains($type, 'warn') ? 'warn' : 'info'),
                'message' => trim((string) (($msg['title'] ?? '').' '.($msg['description'] ?? ''))),
            ];
        }

        return $lines;
    }

    public function redeploy(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $res = $this->client($credentials)->post('/deploys/'.rawurlencode($deploymentId).'/retry');
        $this->assertOk($res->successful(), 'Failed to trigger Netlify redeploy.');

        return [
            'id' => (string) ($res->json('id') ?? $deploymentId),
            'status' => strtolower((string) ($res->json('state') ?? 'building')),
            'url' => $res->json('deploy_ssl_url') ?? null,
        ];
    }

    public function listEnvVars(array $credentials, array $config, string $projectId): array
    {
        $siteRes = $this->client($credentials)->get('/sites/'.rawurlencode($projectId));
        $this->assertOk($siteRes->successful(), 'Failed to load Netlify site details.');

        $accountId = (string) ($siteRes->json('account_id') ?? '');
        if ($accountId !== '') {
            $envRes = $this->client($credentials)->get("/accounts/{$accountId}/env", ['site_id' => $projectId]);
            if ($envRes->successful() && is_array($envRes->json())) {
                $rows = [];
                foreach ($envRes->json() as $env) {
                    $key = (string) ($env['key'] ?? '');
                    $isSecret = (bool) ($env['is_secret'] ?? false);
                    foreach ((array) ($env['values'] ?? []) as $entry) {
                        $rows[] = [
                            'id' => "{$key}-".($entry['context'] ?? 'all'),
                            'key' => $key,
                            'value' => $isSecret ? null : ($entry['value'] ?? null),
                            'masked' => $isSecret || ($entry['value'] ?? null) === null,
                            'targets' => [(string) ($entry['context'] ?? 'production')],
                        ];
                    }
                }

                return $rows;
            }
        }

        $legacyEnv = (array) ($siteRes->json('build_settings.env') ?? []);
        $rows = [];
        foreach ($legacyEnv as $key => $val) {
            $rows[] = [
                'id' => (string) $key,
                'key' => (string) $key,
                'value' => is_string($val) ? $val : null,
                'masked' => ! is_string($val),
                'targets' => ['production'],
            ];
        }

        return $rows;
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return Http::baseUrl((string) config('integrations.deploy.netlify_base_url', 'https://api.netlify.com/api/v1'))
            ->withToken((string) ($credentials['token'] ?? ''))
            ->acceptJson()
            ->timeout((int) config('integrations.http_timeout', 15));
    }

    private function assertOk(bool $ok, string $message): void
    {
        if (! $ok) {
            throw new RuntimeException($message, 422);
        }
    }
}
