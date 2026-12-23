<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use RuntimeException;

/**
 * Handles Vercel project creation, build settings updates, and environment variable CRUD.
 */
trait VercelProjectTrait
{
    public function createProjectAndDeploy(array $credentials, array $config, array $payload): array
    {
        $client = $this->client($credentials);
        $suffix = $this->teamSuffix($config);
        $name = (string) $payload['name'];
        $repo = (string) $payload['repo'];
        $branch = (string) ($payload['branch'] ?? 'main');

        $projectBody = ['name' => $name, 'gitRepository' => ['type' => 'github', 'repo' => $repo]];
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
        $map = ['framework' => 'framework', 'build_command' => 'buildCommand', 'install_command' => 'installCommand', 'output_directory' => 'outputDirectory', 'root_directory' => 'rootDirectory'];
        $body = [];
        foreach ($map as $in => $out) {
            if (! array_key_exists($in, $payload)) {
                continue;
            }
            $val = $payload[$in] === null ? '' : trim((string) $payload[$in]);
            $body[$out] = $val === '' ? null : $val;
        }

        $res = $this->client($credentials)->patch('/v9/projects/'.rawurlencode($projectId).$this->teamSuffix($config), $body);
        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to update Vercel project settings.'), 422);
        }

        return $this->getProjectSettings($credentials, $config, $projectId);
    }

    public function saveEnvVar(array $credentials, array $config, string $projectId, array $payload): array
    {
        $client = $this->client($credentials);
        $envId = isset($payload['env_id']) ? trim((string) $payload['env_id']) : '';
        $body = ['key' => (string) $payload['key'], 'value' => (string) $payload['value'], 'type' => 'encrypted', 'target' => array_values((array) ($payload['targets'] ?? ['production', 'preview']))];

        $res = $envId !== ''
            ? $client->patch('/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$this->teamSuffix($config), $body)
            : $client->post('/v10/projects/'.rawurlencode($projectId).'/env?'.http_build_query($this->teamQuery($config, ['upsert' => 'true'])), $body);

        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to save Vercel environment variable.'), 422);
        }

        return ['id' => (string) ($res->json('id') ?? $res->json('created.id') ?? $envId), 'key' => (string) $payload['key']];
    }

    public function deleteEnvVar(array $credentials, array $config, string $projectId, string $envId): void
    {
        $res = $this->client($credentials)->delete('/v9/projects/'.rawurlencode($projectId).'/env/'.rawurlencode($envId).$this->teamSuffix($config));
        if ($res->failed()) {
            throw new RuntimeException((string) ($res->json('error.message') ?? 'Failed to delete Vercel environment variable.'), 422);
        }
    }
}
