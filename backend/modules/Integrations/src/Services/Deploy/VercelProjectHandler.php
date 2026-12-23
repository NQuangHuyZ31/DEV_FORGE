<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use RuntimeException;

/**
 * Isolated Vercel project creation, build settings, and env var operations (composition helper).
 */
class VercelProjectHandler
{
    public const FIELD_MAP = [
        'framework' => 'framework',
        'build_command' => 'buildCommand',
        'install_command' => 'installCommand',
        'output_directory' => 'outputDirectory',
        'root_directory' => 'rootDirectory',
    ];

    /**
     * @param  array<string, string|null>  $settingsBody
     * @param  list<array{key: string, value: string, targets: list<string>}>  $envEntries
     * @param  array<string, mixed>  $payload
     * @return array{project_id: string, project_name: string, deployment_id: string|null, status: string, url: string|null}
     */
    public function createAndDeploy(
        PendingRequest $client,
        string $teamSuffix,
        array $payload,
        array $settingsBody,
        array $envEntries,
    ): array {
        $name = (string) $payload['name'];
        $repo = (string) $payload['repo'];
        $branch = (string) ($payload['branch'] ?? 'main');

        $projectBody = array_merge(['name' => $name, 'gitRepository' => ['type' => 'github', 'repo' => $repo]], $settingsBody);
        if ($envEntries !== []) {
            $projectBody['environmentVariables'] = array_map(
                static fn (array $e): array => ['key' => $e['key'], 'value' => $e['value'], 'type' => 'encrypted', 'target' => $e['targets']],
                $envEntries,
            );
        }

        $projRes = $client->post('/v10/projects'.$teamSuffix, $projectBody);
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
            $depRes = $client->post('/v13/deployments'.$teamSuffix, [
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

    /** @param array<string, string|null> $settingsBody */
    public function patchSettings(PendingRequest $client, string $teamSuffix, string $projectId, array $settingsBody): void
    {
        $res = $client->patch('/v9/projects/'.rawurlencode($projectId).$teamSuffix, $settingsBody);
        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to update Vercel project settings.'), 422);
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     * @param  array<string, mixed>  $upsertQuery
     * @return array{id: string, key: string}
     */
    public function saveEnvVar(
        PendingRequest $client,
        string $teamSuffix,
        array $upsertQuery,
        string $projectId,
        array $payload,
    ): array {
        $envId = isset($payload['env_id']) ? trim((string) $payload['env_id']) : '';
        $body = [
            'key' => (string) $payload['key'],
            'value' => (string) $payload['value'],
            'type' => 'encrypted',
            'target' => array_values((array) ($payload['targets'] ?? ['production', 'preview'])),
        ];

        $res = $envId !== ''
            ? $client->patch('/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$teamSuffix, $body)
            : $client->post('/v10/projects/'.rawurlencode($projectId).'/env?'.http_build_query($upsertQuery), $body);

        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to save Vercel environment variable.'), 422);
        }

        return ['id' => (string) ($res->json('id') ?? $res->json('created.id') ?? $envId), 'key' => (string) $payload['key']];
    }

    public function deleteEnvVar(PendingRequest $client, string $teamSuffix, string $projectId, string $envId): void
    {
        $res = $client->delete('/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$teamSuffix);
        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to delete Vercel environment variable.'), 422);
        }
    }
}
