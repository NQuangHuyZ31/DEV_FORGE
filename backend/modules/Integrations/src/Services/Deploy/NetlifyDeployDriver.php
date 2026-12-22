<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use RuntimeException;

class NetlifyDeployDriver extends AbstractDeployDriver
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

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null, array $filters = []): array
    {
        $page = max(1, (int) ($cursor ?? 1));
        $query = [
            'per_page' => 20,
            'page' => $page,
        ];
        $statusFilter = $filters['status'] ?? null;
        if (is_string($statusFilter) && in_array($statusFilter, ['ready', 'error', 'building'], true)) {
            $query['state'] = $statusFilter;
        }
        $res = $this->client($credentials)->get('/sites/'.rawurlencode($projectId).'/deploys', $query);
        $this->assertOk($res->successful(), 'Failed to load Netlify deployments.');

        $rawItems = collect($res->json() ?? []);
        $hasMore = $rawItems->count() === 20;
        $targetFilter = $filters['target'] ?? null;

        $items = $rawItems->map(fn (array $d): array => [
            'id' => (string) ($d['id'] ?? ''),
            'status' => strtolower((string) ($d['state'] ?? 'unknown')),
            'target' => (string) ($d['context'] ?? 'production'),
            'branch' => (string) ($d['branch'] ?? ''),
            'commit_message' => (string) ($d['title'] ?? ''),
            'commit_sha' => substr((string) ($d['commit_ref'] ?? ''), 0, 7),
            'url' => $d['deploy_ssl_url'] ?? $d['ssl_url'] ?? null,
            'created_at' => $d['created_at'] ?? null,
        ]);
        if (is_string($targetFilter) && $targetFilter !== '') {
            $items = $items->filter(fn (array $d): bool => strtolower($d['target']) === $targetFilter);
        }

        return [
            'items' => $items->values()->all(),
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

    public function getProjectSettings(array $credentials, array $config, string $projectId): array
    {
        $res = $this->client($credentials)->get('/sites/'.rawurlencode($projectId));
        $this->assertOk($res->successful(), 'Failed to load Netlify site settings.');

        $s = (array) $res->json();
        $build = (array) ($s['build_settings'] ?? []);
        $hasSsl = isset($s['ssl']) ? (bool) $s['ssl'] : null;

        $domains = [];
        $defaultDomain = (string) ($s['default_domain'] ?? '');
        if ($defaultDomain !== '') {
            $domains[] = ['name' => $defaultDomain, 'type' => 'subdomain', 'verified' => true, 'ssl' => $hasSsl, 'redirect' => null];
        }
        $customDomain = (string) ($s['custom_domain'] ?? '');
        if ($customDomain !== '') {
            $domains[] = ['name' => $customDomain, 'type' => 'primary', 'verified' => true, 'ssl' => $hasSsl, 'redirect' => null];
        }
        foreach ((array) ($s['domain_aliases'] ?? []) as $alias) {
            if (is_string($alias) && $alias !== '') {
                $domains[] = ['name' => $alias, 'type' => 'alias', 'verified' => true, 'ssl' => $hasSsl, 'redirect' => null];
            }
        }

        return [
            'id' => (string) ($s['id'] ?? $projectId),
            'name' => (string) ($s['name'] ?? $projectId),
            'framework' => $build['framework'] ?? null,
            'node_version' => $build['env']['NODE_VERSION'] ?? null,
            'build_command' => $build['cmd'] ?? null,
            'install_command' => null,
            'output_directory' => $build['dir'] ?? null,
            'root_directory' => $build['base'] ?? null,
            'production_branch' => $build['repo_branch'] ?? null,
            'repo' => $build['repo_path'] ?? null,
            'primary_url' => $s['ssl_url'] ?? $s['url'] ?? null,
            'created_at' => $s['created_at'] ?? null,
            'updated_at' => $s['updated_at'] ?? null,
            'domains' => $domains,
        ];
    }

    public function getUsage(array $credentials, array $config = []): array
    {
        $client = $this->client($credentials);
        $accountsRes = $client->get('/accounts');
        $this->assertOk($accountsRes->successful(), 'Failed to load Netlify account usage.');

        $accounts = (array) $accountsRes->json();
        $account = is_array($accounts[0] ?? null) ? $accounts[0] : [];
        $slug = (string) ($account['slug'] ?? '');
        $plan = (string) ($account['type_name'] ?? $account['type_slug'] ?? '');
        $name = (string) ($account['name'] ?? $slug);
        $caps = (array) ($account['capabilities'] ?? []);

        $metrics = [];

        if ($slug !== '') {
            $bwRes = $client->get('/accounts/'.rawurlencode($slug).'/bandwidth');
            if ($bwRes->successful() && is_array($bwRes->json())) {
                $used = isset($bwRes->json()['used']) ? (float) $bwRes->json()['used'] : null;
                $included = isset($bwRes->json()['included']) ? (float) $bwRes->json()['included'] : null;
                if ($used !== null || $included !== null) {
                    $metrics[] = [
                        'key' => 'bandwidth',
                        'label' => 'Bandwidth',
                        'used' => $used,
                        'limit' => $included,
                        'unit' => 'bytes',
                        'note' => null,
                    ];
                }
            }
        }

        $buildUsed = isset($caps['build_minutes']['used']) ? (float) $caps['build_minutes']['used'] : null;
        $buildIncluded = isset($caps['build_minutes']['included']) ? (float) $caps['build_minutes']['included'] : null;
        if ($buildUsed !== null || $buildIncluded !== null) {
            $metrics[] = [
                'key' => 'build_minutes',
                'label' => 'Build Minutes',
                'used' => $buildUsed,
                'limit' => $buildIncluded,
                'unit' => 'minutes',
                'note' => null,
            ];
        }

        $sitesUsed = isset($caps['sites']['used']) ? (float) $caps['sites']['used'] : null;
        $sitesIncluded = isset($caps['sites']['included']) ? (float) $caps['sites']['included'] : null;
        if ($sitesUsed !== null || $sitesIncluded !== null) {
            $metrics[] = [
                'key' => 'sites',
                'label' => 'Sites',
                'used' => $sitesUsed,
                'limit' => $sitesIncluded,
                'unit' => 'count',
                'note' => null,
            ];
        }

        return [
            'provider' => $this->provider(),
            'plan' => $plan !== '' ? $plan : null,
            'account_name' => $name !== '' ? $name : null,
            'metrics' => $metrics,
            'note' => count($metrics) === 0 ? 'Account capabilities and bandwidth metrics were not returned by Netlify API.' : null,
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
        $res = $this->client($credentials)->delete(
            '/sites/'.rawurlencode($projectId).'/deploys/'.rawurlencode($deploymentId),
        );
        if ($res->failed()) {
            $errMsg = (string) ($res->json('message') ?? 'Failed to delete Netlify deploy.');
            throw new RuntimeException($errMsg, 422);
        }
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return $this->bearerClient(
            (string) config('integrations.deploy.netlify_base_url', 'https://api.netlify.com/api/v1'),
            $credentials,
        );
    }
}
