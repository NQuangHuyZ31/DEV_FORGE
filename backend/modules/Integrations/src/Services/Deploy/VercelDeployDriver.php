<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use RuntimeException;

class VercelDeployDriver extends AbstractDeployDriver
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

    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null, array $filters = []): array
    {
        $query = [
            'projectId' => $projectId,
            'limit' => 20,
        ];
        if ($cursor !== null && $cursor !== '' && ctype_digit($cursor)) {
            $query['until'] = (int) $cursor;
        }
        $targetFilter = $filters['target'] ?? null;
        if (is_string($targetFilter) && in_array($targetFilter, ['production', 'preview'], true)) {
            $query['target'] = $targetFilter;
        }
        $statusFilter = $filters['status'] ?? null;
        if (is_string($statusFilter) && $statusFilter !== '') {
            $allowedStates = ['READY', 'ERROR', 'BUILDING', 'QUEUED', 'INITIALIZING', 'CANCELED'];
            $upper = strtoupper($statusFilter);
            if (in_array($upper, $allowedStates, true)) {
                $query['state'] = $upper;
            }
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

    public function getProjectSettings(array $credentials, array $config, string $projectId): array
    {
        $client = $this->client($credentials);
        $query = $this->teamQuery($config);
        $res = $client->get('/v9/projects/'.rawurlencode($projectId), $query);
        $this->assertOk($res->successful(), 'Failed to load Vercel project settings.');

        $p = (array) $res->json();
        $link = (array) ($p['link'] ?? []);
        $repo = isset($link['org'], $link['repo']) ? "{$link['org']}/{$link['repo']}" : ($link['repo'] ?? null);

        $domainsRes = $client->get('/v9/projects/'.rawurlencode($projectId).'/domains', $query);
        $domains = $domainsRes->successful()
            ? collect($domainsRes->json('domains') ?? [])->map(fn (array $d): array => [
                'name' => (string) ($d['name'] ?? ''),
                'type' => str_ends_with((string) ($d['name'] ?? ''), '.vercel.app') ? 'subdomain' : 'custom',
                'verified' => (bool) ($d['verified'] ?? false),
                'ssl' => isset($d['verified']) ? (bool) $d['verified'] : null,
                'redirect' => $d['redirect'] ?? null,
            ])->filter(fn (array $d): bool => $d['name'] !== '')->values()->all()
            : [];

        $aliasUrl = $p['targets']['production']['alias'][0] ?? null;

        return [
            'id' => (string) ($p['id'] ?? $projectId),
            'name' => (string) ($p['name'] ?? $projectId),
            'framework' => $p['framework'] ?? null,
            'node_version' => $p['nodeVersion'] ?? null,
            'build_command' => $p['buildCommand'] ?? null,
            'install_command' => $p['installCommand'] ?? null,
            'output_directory' => $p['outputDirectory'] ?? null,
            'root_directory' => $p['rootDirectory'] ?? null,
            'production_branch' => $link['productionBranch'] ?? null,
            'repo' => is_string($repo) ? $repo : null,
            'primary_url' => is_string($aliasUrl) && $aliasUrl !== '' ? "https://{$aliasUrl}" : null,
            'created_at' => isset($p['createdAt']) ? date('c', (int) ($p['createdAt'] / 1000)) : null,
            'updated_at' => isset($p['updatedAt']) ? date('c', (int) ($p['updatedAt'] / 1000)) : null,
            'domains' => $domains,
        ];
    }

    public function getUsage(array $credentials, array $config = []): array
    {
        $client = $this->client($credentials);
        $teamId = trim((string) ($config['team_id'] ?? ''));

        $plan = null;
        $accountName = null;
        if ($teamId !== '') {
            $teamRes = $client->get('/v2/teams/'.rawurlencode($teamId));
            if ($teamRes->successful()) {
                $plan = $teamRes->json('billing.plan');
                $accountName = $teamRes->json('name') ?? $teamRes->json('slug') ?? $teamId;
            }
        } else {
            $userRes = $client->get('/v2/user');
            if ($userRes->successful()) {
                $user = (array) ($userRes->json('user') ?? []);
                $plan = $user['billing']['plan'] ?? $user['defaultTeamId'] ?? null;
                $accountName = $user['username'] ?? $user['name'] ?? $user['email'] ?? null;
            }
        }

        $projRes = $client->get('/v9/projects', $this->teamQuery($config, ['limit' => 50]));
        $projectCount = $projRes->successful() ? count((array) ($projRes->json('projects') ?? [])) : null;

        $metrics = [];
        if ($projectCount !== null) {
            $metrics[] = [
                'key' => 'projects',
                'label' => 'Projects',
                'used' => $projectCount,
                'limit' => null,
                'unit' => 'count',
                'note' => null,
            ];
        }

        return [
            'provider' => $this->provider(),
            'plan' => is_string($plan) && $plan !== '' ? $plan : null,
            'account_name' => is_string($accountName) && $accountName !== '' ? $accountName : null,
            'metrics' => $metrics,
            'note' => 'Vercel REST API does not expose detailed bandwidth or edge usage for standard tokens / Hobby plans.',
        ];
    }

    public function createProjectAndDeploy(array $credentials, array $config, array $payload): array
    {
        $client = $this->client($credentials);
        $suffix = $this->teamSuffix($config);
        $name = (string) $payload['name'];
        $repo = (string) $payload['repo'];
        $branch = (string) ($payload['branch'] ?? 'main');

        $projectBody = [
            'name' => $name,
            'gitRepository' => ['type' => 'github', 'repo' => $repo],
        ];
        foreach (['framework' => 'framework', 'build_command' => 'buildCommand', 'install_command' => 'installCommand', 'output_directory' => 'outputDirectory', 'root_directory' => 'rootDirectory'] as $in => $out) {
            $val = isset($payload[$in]) ? trim((string) $payload[$in]) : '';
            if ($val !== '') {
                $projectBody[$out] = $val;
            }
        }
        $envVars = [];
        foreach ((array) ($payload['env_vars'] ?? []) as $row) {
            if (! is_array($row) || trim((string) ($row['key'] ?? '')) === '') {
                continue;
            }
            $envVars[] = [
                'key' => trim((string) $row['key']),
                'value' => (string) ($row['value'] ?? ''),
                'type' => 'encrypted',
                'target' => ! empty($row['targets']) ? array_values((array) $row['targets']) : ['production', 'preview'],
            ];
        }
        if ($envVars !== []) {
            $projectBody['environmentVariables'] = $envVars;
        }

        $projRes = $client->post('/v10/projects'.$suffix, $projectBody);
        if ($projRes->failed()) {
            $err = (string) ($projRes->json('error.message') ?? 'Failed to create Vercel project.');
            if (str_contains(strtolower($err), 'git') || str_contains(strtolower($err), 'repo') || $projRes->status() === 403) {
                $err .= ' (Ensure Vercel GitHub App has access to this repository.)';
            }
            throw new RuntimeException($err, 422);
        }

        $projectId = (string) ($projRes->json('id') ?? $name);
        $repoId = $projRes->json('link.repoId');
        $deployId = null;
        $status = 'created';
        $url = null;

        if ($repoId !== null && $repoId !== '') {
            $depRes = $client->post('/v13/deployments'.$suffix, [
                'name' => $name,
                'target' => 'production',
                'gitSource' => ['type' => 'github', 'repoId' => $repoId, 'ref' => $branch],
            ]);
            if ($depRes->successful()) {
                $deployId = (string) ($depRes->json('id') ?? '');
                $status = strtolower((string) ($depRes->json('readyState') ?? 'queued'));
                $url = $depRes->json('url') ? 'https://'.$depRes->json('url') : null;
            }
        }

        return [
            'project_id' => $projectId,
            'project_name' => (string) ($projRes->json('name') ?? $name),
            'deployment_id' => $deployId !== '' ? $deployId : null,
            'status' => $status,
            'url' => $url,
        ];
    }

    public function updateProjectSettings(array $credentials, array $config, string $projectId, array $payload): array
    {
        $map = [
            'framework' => 'framework',
            'build_command' => 'buildCommand',
            'install_command' => 'installCommand',
            'output_directory' => 'outputDirectory',
            'root_directory' => 'rootDirectory',
        ];
        $body = [];
        foreach ($map as $in => $out) {
            if (! array_key_exists($in, $payload)) {
                continue;
            }
            $val = $payload[$in] === null ? '' : trim((string) $payload[$in]);
            $body[$out] = $val === '' ? null : $val;
        }

        $res = $this->client($credentials)->patch(
            '/v9/projects/'.rawurlencode($projectId).$this->teamSuffix($config),
            $body,
        );
        if ($res->failed()) {
            $errMsg = (string) ($res->json('error.message') ?? 'Failed to update Vercel project settings.');
            throw new RuntimeException($errMsg, 422);
        }

        return $this->getProjectSettings($credentials, $config, $projectId);
    }

    public function saveEnvVar(array $credentials, array $config, string $projectId, array $payload): array
    {
        $client = $this->client($credentials);
        $envId = isset($payload['env_id']) ? trim((string) $payload['env_id']) : '';
        $body = [
            'key' => (string) $payload['key'],
            'value' => (string) $payload['value'],
            'type' => 'encrypted',
            'target' => array_values((array) ($payload['targets'] ?? ['production', 'preview'])),
        ];

        if ($envId !== '') {
            $res = $client->patch('/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$this->teamSuffix($config), $body);
        } else {
            $query = $this->teamQuery($config, ['upsert' => 'true']);
            $res = $client->post('/v10/projects/'.rawurlencode($projectId).'/env?'.http_build_query($query), $body);
        }

        if ($res->failed()) {
            $errMsg = (string) ($res->json('error.message') ?? 'Failed to save Vercel environment variable.');
            throw new RuntimeException($errMsg, 422);
        }

        return [
            'id' => (string) ($res->json('id') ?? $res->json('created.id') ?? $envId),
            'key' => (string) $payload['key'],
        ];
    }

    public function deleteEnvVar(array $credentials, array $config, string $projectId, string $envId): void
    {
        $res = $this->client($credentials)->delete(
            '/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$this->teamSuffix($config),
        );
        if ($res->failed()) {
            $errMsg = (string) ($res->json('error.message') ?? 'Failed to delete Vercel environment variable.');
            throw new RuntimeException($errMsg, 422);
        }
    }

    public function deleteDeployment(array $credentials, array $config, string $projectId, string $deploymentId): void
    {
        $res = $this->client($credentials)->delete(
            '/v13/deployments/'.rawurlencode($deploymentId).$this->teamSuffix($config),
        );
        if ($res->failed()) {
            $errMsg = (string) ($res->json('error.message') ?? 'Failed to delete Vercel deployment.');
            throw new RuntimeException($errMsg, 422);
        }
    }

    /** @param array<string, mixed> $credentials */
    private function client(array $credentials): PendingRequest
    {
        return $this->bearerClient(
            (string) config('integrations.deploy.vercel_base_url', 'https://api.vercel.com'),
            $credentials,
        );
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
}
