<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use RuntimeException;

class CloudflarePagesDriver extends AbstractDeployDriver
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

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null, array $filters = []): array
    {
        $accountId = $this->requireAccountId($config);
        $page = max(1, (int) ($cursor ?? 1));
        $query = [
            'per_page' => 20,
            'page' => $page,
        ];
        $targetFilter = $filters['target'] ?? null;
        if (is_string($targetFilter) && in_array($targetFilter, ['production', 'preview'], true)) {
            $query['env'] = $targetFilter;
        }
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId).'/deployments', $query);
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages deployments.');

        $rawItems = collect($res->json('result') ?? []);
        $statusFilter = $filters['status'] ?? null;
        $items = $rawItems->map(function (array $d): array {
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
        });
        if (is_string($statusFilter) && $statusFilter !== '') {
            $items = $items->filter(fn (array $d): bool => strtolower($d['status']) === $statusFilter);
        }

        $totalPages = (int) ($res->json('result_info.total_pages') ?? 0);
        $hasMore = $totalPages > 0 ? $page < $totalPages : $rawItems->count() === 20;

        return [
            'items' => $items->values()->all(),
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

    public function getProjectSettings(array $credentials, array $config, string $projectId): array
    {
        $accountId = $this->requireAccountId($config);
        $client = $this->client($credentials);
        $basePath = '/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId);

        $res = $client->get($basePath);
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages project settings.');

        $p = (array) ($res->json('result') ?? []);
        $build = (array) ($p['build_config'] ?? []);
        $source = (array) ($p['source']['config'] ?? []);
        $repo = isset($source['owner'], $source['repo_name']) ? "{$source['owner']}/{$source['repo_name']}" : null;

        $domains = [];
        $subdomain = (string) ($p['subdomain'] ?? '');
        if ($subdomain !== '') {
            $domains[] = ['name' => $subdomain, 'type' => 'subdomain', 'verified' => true, 'ssl' => true, 'redirect' => null];
        }

        $domainsRes = $client->get($basePath.'/domains');
        if ($domainsRes->successful()) {
            foreach ((array) ($domainsRes->json('result') ?? []) as $d) {
                if (! is_array($d) || empty($d['name'])) {
                    continue;
                }
                $status = strtolower((string) ($d['status'] ?? ''));
                $domains[] = [
                    'name' => (string) $d['name'],
                    'type' => 'custom',
                    'verified' => $status === 'active',
                    'ssl' => $status === 'active',
                    'redirect' => null,
                ];
            }
        }

        return [
            'id' => (string) ($p['id'] ?? $p['name'] ?? $projectId),
            'name' => (string) ($p['name'] ?? $projectId),
            'framework' => null,
            'node_version' => $p['deployment_configs']['production']['env_vars']['NODE_VERSION']['value'] ?? null,
            'build_command' => $build['build_command'] ?? null,
            'install_command' => null,
            'output_directory' => $build['destination_dir'] ?? null,
            'root_directory' => $build['root_dir'] ?? null,
            'production_branch' => $p['production_branch'] ?? $source['production_branch'] ?? null,
            'repo' => $repo,
            'primary_url' => $subdomain !== '' ? "https://{$subdomain}" : null,
            'created_at' => $p['created_on'] ?? null,
            'updated_at' => $p['latest_deployment']['created_on'] ?? $p['created_on'] ?? null,
            'domains' => $domains,
        ];
    }

    public function getUsage(array $credentials, array $config = []): array
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->get('/accounts/'.rawurlencode($accountId).'/pages/projects', ['per_page' => 50]);
        $this->assertOk($res->successful(), 'Failed to load Cloudflare Pages usage.');

        $projects = (array) ($res->json('result') ?? []);
        $projectCount = count($projects);
        $domainCount = 0;
        foreach ($projects as $p) {
            if (is_array($p) && isset($p['domains']) && is_array($p['domains'])) {
                $domainCount += count($p['domains']);
            }
        }

        return [
            'provider' => $this->provider(),
            'plan' => null,
            'account_name' => $accountId,
            'metrics' => [
                [
                    'key' => 'projects',
                    'label' => 'Projects',
                    'used' => $projectCount,
                    'limit' => null,
                    'unit' => 'count',
                    'note' => null,
                ],
                [
                    'key' => 'domains',
                    'label' => 'Domains',
                    'used' => $domainCount,
                    'limit' => null,
                    'unit' => 'count',
                    'note' => null,
                ],
            ],
            'note' => 'Detailed request and bandwidth quotas require Cloudflare GraphQL Analytics API (Account Analytics: Read permission).',
        ];
    }

    public function createProjectAndDeploy(array $credentials, array $config, array $payload): array
    {
        throw new RuntimeException('Auto-deploy from GitHub repository is currently supported for Vercel only.', 422);
    }

    public function updateProjectSettings(array $credentials, array $config, string $projectId, array $payload): array
    {
        throw new RuntimeException('Editing build settings is currently supported for Vercel only.', 422);
    }

    public function saveEnvVar(array $credentials, array $config, string $projectId, array $payload): array
    {
        throw new RuntimeException('Managing environment variables is currently supported for Vercel only.', 422);
    }

    public function deleteEnvVar(array $credentials, array $config, string $projectId, string $envId): void
    {
        throw new RuntimeException('Managing environment variables is currently supported for Vercel only.', 422);
    }

    public function deleteDeployment(array $credentials, array $config, string $projectId, string $deploymentId): void
    {
        $accountId = $this->requireAccountId($config);
        $res = $this->client($credentials)->delete(
            '/accounts/'.rawurlencode($accountId).'/pages/projects/'.rawurlencode($projectId).'/deployments/'.rawurlencode($deploymentId),
        );
        if ($res->failed() || $res->json('success') === false) {
            $errMsg = (string) ($res->json('errors.0.message') ?? 'Failed to delete Cloudflare Pages deployment.');
            throw new RuntimeException($errMsg, 422);
        }
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return $this->bearerClient(
            (string) config('integrations.deploy.cloudflare_base_url', 'https://api.cloudflare.com/client/v4'),
            $credentials,
        );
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
}
