<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use App\Models\User;
use Modules\Integrations\Services\IntegrationRegistryService;
use Modules\Integrations\Services\Ops\WebhookAlertService;
use RuntimeException;

class DeployService
{
    public function __construct(
        private readonly IntegrationRegistryService $registry,
        private readonly DeployProviderManager $manager,
        private readonly ?WebhookAlertService $webhooks = null,
    ) {}

    /** @return list<array<string, mixed>> */
    public function listProjects(User $user, string $provider): array
    {
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->listProjects($credentials, $config);
    }

    /**
     * @param  array{target?: string|null, status?: string|null}  $filters
     * @return array{items: list<array<string, mixed>>, next_cursor: string|null, has_more: bool}
     */
    public function listDeployments(User $user, string $provider, string $projectId, ?string $cursor = null, array $filters = []): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->listDeployments($credentials, $config, $projectId, $cursor, $filters);
    }

    /** @return list<array<string, mixed>> */
    public function getDeploymentLogs(User $user, string $provider, string $projectId, string $deploymentId): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        $this->assertSafeSegment($deploymentId, 'deployment_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->getDeploymentLogs($credentials, $config, $projectId, $deploymentId);
    }

    /** @return array<string, mixed> */
    public function redeploy(User $user, string $provider, string $projectId, string $deploymentId): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        $this->assertSafeSegment($deploymentId, 'deployment_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        $res = $this->manager->driver($provider)->redeploy($credentials, $config, $projectId, $deploymentId);
        $this->webhooks?->notifyEvent($user, 'Deploy Triggered ('.strtoupper($provider).')', "Project: {$projectId}\nURL: ".($res['url'] ?? 'pending'));

        return $res;
    }

    /** @return list<array<string, mixed>> */
    public function listEnvVars(User $user, string $provider, string $projectId): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->listEnvVars($credentials, $config, $projectId);
    }

    /** @return array<string, mixed> */
    public function getProjectSettings(User $user, string $provider, string $projectId): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->getProjectSettings($credentials, $config, $projectId);
    }

    /**
     * @param  list<string>  $deploymentIds
     * @return array{deleted: list<string>, failed: list<array{id: string, error: string}>}
     */
    public function deleteDeployments(User $user, string $provider, string $projectId, array $deploymentIds): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);
        $driver = $this->manager->driver($provider);

        $deleted = [];
        $failed = [];
        foreach (array_values(array_unique($deploymentIds)) as $id) {
            $id = (string) $id;
            try {
                $this->assertSafeSegment($id, 'deployment_id');
                $driver->deleteDeployment($credentials, $config, $projectId, $id);
                $deleted[] = $id;
            } catch (RuntimeException $e) {
                $failed[] = ['id' => $id, 'error' => $e->getMessage()];
            }
        }

        return ['deleted' => $deleted, 'failed' => $failed];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{project_id: string, project_name: string, deployment_id: string|null, status: string, url: string|null}
     */
    public function createProjectAndDeploy(User $user, string $provider, array $payload): array
    {
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        $res = $this->manager->driver($provider)->createProjectAndDeploy($credentials, $config, $payload);
        $name = (string) ($payload['name'] ?? 'project');
        $this->webhooks?->notifyEvent($user, 'New Project Deployed ('.strtoupper($provider).')', "Project: {$name}\nURL: ".($res['url'] ?? 'pending'));

        return $res;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function updateProjectSettings(User $user, string $provider, string $projectId, array $payload): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->updateProjectSettings($credentials, $config, $projectId, $payload);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function saveEnvVar(User $user, string $provider, string $projectId, array $payload): array
    {
        $this->assertSafeSegment($projectId, 'project_id');
        if (! empty($payload['env_id'])) {
            $this->assertSafeSegment((string) $payload['env_id'], 'env_id');
        }
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->saveEnvVar($credentials, $config, $projectId, $payload);
    }

    public function deleteEnvVar(User $user, string $provider, string $projectId, string $envId): void
    {
        $this->assertSafeSegment($projectId, 'project_id');
        $this->assertSafeSegment($envId, 'env_id');
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        $this->manager->driver($provider)->deleteEnvVar($credentials, $config, $projectId, $envId);
    }

    /** @return array<string, mixed> */
    public function getUsage(User $user, string $provider): array
    {
        [$credentials, $config] = $this->resolveCredentials($user, $provider);

        return $this->manager->driver($provider)->getUsage($credentials, $config);
    }

    /** @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    private function resolveCredentials(User $user, string $provider): array
    {
        if (! $this->manager->supports($provider)) {
            throw new RuntimeException("Unsupported deploy provider: {$provider}.", 422);
        }

        $raw = $this->registry->getDecryptedToken($user, $provider);
        if (! is_string($raw) || $raw === '') {
            throw new RuntimeException("Provider {$provider} is not connected.", 422);
        }

        $decoded = json_decode($raw, true);
        if (! is_array($decoded)) {
            throw new RuntimeException('Corrupted provider credentials.', 422);
        }

        return [(array) ($decoded['credentials'] ?? []), (array) ($decoded['config'] ?? [])];
    }

    private function assertSafeSegment(string $value, string $field): void
    {
        if ($value === '' || ! preg_match('/^[a-zA-Z0-9._-]+$/', $value)) {
            throw new RuntimeException("Invalid {$field} parameter.", 422);
        }
    }
}
