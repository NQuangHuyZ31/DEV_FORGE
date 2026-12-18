<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CloudflarePagesDriver implements DeployDriverInterface
{
    public function provider(): string
    {
        return 'cloudflare_pages';
    }

    public function verify(array $credentials, array $config = []): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects', ['per_page' => 5]);
        if ($res->failed() || ! (bool) $res->json('success')) {
            throw new RuntimeException('Invalid Cloudflare API token or Account ID.', 422);
        }

        return [
            'account_label' => "CF Pages ({$accountId})",
            'metadata' => ['account_id' => $accountId],
        ];
    }

    public function listProjects(array $credentials, array $config = []): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects');
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages projects.');

        return collect($res->json('result') ?? [])->map(fn (array $p): array => [
            'id' => (string) ($p['name'] ?? ''),
            'name' => (string) ($p['name'] ?? ''),
            'framework' => null,
            'url' => isset($p['subdomain']) ? 'https://'.$p['subdomain'] : null,
            'updated_at' => $p['latest_deployment']['created_on'] ?? $p['created_on'] ?? null,
        ])->values()->all();
    }

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null): array
    {
        $accountId = $this->requireAccountId($config);
        $page = max(1, (int) ($cursor ?? 1));
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId).'/deployments', [
            'per_page' => 20,
            'page' => $page,
        ]);
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages deployments.');

        $items = collect($res->json('result') ?? [])->map(function (array $d): array {
            $trigger = (array) ($d['deployment_trigger']['metadata'] ?? []);
            $stageStatus = strtolower((string) ($d['latest_stage']['status'] ?? 'unknown'));

            return [
                'id' => (string) ($d['id'] ?? ''),
                'status' => $stageStatus === 'success' ? 'ready' : ($stageStatus === 'failure' ? 'error' : $stageStatus),
                'target' => (string) ($d['environment'] ?? 'production'),
                'branch' => (string) ($trigger['branch'] ?? ''),
                'commit_message' => (string) ($trigger['commit_message'] ?? ''),
                'commit_sha' => substr((string) ($trigger['commit_hash'] ?? ''), 0, 7),
                'url' => $d['url'] ?? null,
                'created_at' => $d['created_on'] ?? null,
            ];
        })->values()->all();

        $totalPages = (int) ($res->json('result_info.total_pages') ?? 0);
        $hasMore = $totalPages > 0 ? $page < $totalPages : count($items) === 20;

        return [
            'items' => $items,
            'next_cursor' => $hasMore ? (string) ($page + 1) : null,
            'has_more' => $hasMore,
        ];
    }

    public function getDeploymentLogs(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->get(
            '/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId).'/deployments/'.rawurlencode($deploymentId).'/history/logs',
        );
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages build logs.');

        return collect($res->json('result.data') ?? [])->map(function (array $row): array {
            $line = (string) ($row['line'] ?? '');
            $lower = strtolower($line);
            $level = str_contains($lower, 'error') ? 'error' : (str_contains($lower, 'warn') ? 'warn' : 'info');

            return [
                'timestamp' => (string) ($row['ts'] ?? ''),
                'level' => $level,
                'message' => $line,
            ];
        })->filter(fn (array $r): bool => $r['message'] !== '')->values()->all();
    }

    public function redeploy(array $credentials, array $config, string $projectId, string $deploymentId): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->post(
            '/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId).'/deployments/'.rawurlencode($deploymentId).'/retry',
        );
        $this->assertOk($res->successful(), 'Failed to trigger Cloudflare Pages redeploy.');

        return [
            'id' => (string) ($res->json('result.id') ?? $deploymentId),
            'status' => strtolower((string) ($res->json('result.latest_stage.status') ?? 'queued')),
            'url' => $res->json('result.url') ?? null,
        ];
    }

    public function listEnvVars(array $credentials, array $config, string $projectId): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId));
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages environment variables.');

        $configs = (array) ($res->json('result.deployment_configs') ?? []);
        $rows = [];
        foreach (['production', 'preview'] as $target) {
            $vars = (array) ($configs[$target]['env_vars'] ?? []);
            foreach ($vars as $key => $meta) {
                $isSecret = ($meta['type'] ?? '') === 'secret_text';
                $rows[] = [
                    'id' => "{$target}-{$key}",
                    'key' => (string) $key,
                    'value' => $isSecret ? null : ($meta['value'] ?? null),
                    'masked' => $isSecret || ($meta['value'] ?? null) === null,
                    'targets' => [$target],
                ];
            }
        }

        return $rows;
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return Http::baseUrl((string) config('integrations.deploy.cloudflare_base_url', 'https://api.cloudflare.com/client/v4'))
            ->withToken((string) ($credentials['token'] ?? ''))
            ->acceptJson()
            ->timeout((int) config('integrations.http_timeout', 15));
    }

    /** @param array<string, mixed> $config */
    private function requireAccountId(array $config): string
    {
        $accountId = trim((string) ($config['account_id'] ?? ''));
        if ($accountId === '') {
            throw new RuntimeException('Cloudflare Account ID is required.', 422);
        }

        return $accountId;
    }

    private function assertOk(bool $ok, string $message): void
    {
        if (! $ok) {
            throw new RuntimeException($message, 422);
        }
    }
}
