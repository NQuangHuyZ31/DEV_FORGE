<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

interface DeployDriverInterface
{
    public function provider(): string;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{account_label: string, metadata: array<string, mixed>}
     */
    public function verify(array $credentials, array $config = []): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return list<array<string, mixed>>
     */
    public function listProjects(array $credentials, array $config = []): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @param  array{target?: string|null, status?: string|null}  $filters
     * @return array{items: list<array<string, mixed>>, next_cursor: string|null, has_more: bool}
     */
    public function listDeployments(array $credentials, array $config, string $projectId, ?string $cursor = null, array $filters = []): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return list<array<string, mixed>>
     */
    public function getDeploymentLogs(array $credentials, array $config, string $projectId, string $deploymentId): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    public function redeploy(array $credentials, array $config, string $projectId, string $deploymentId): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return list<array<string, mixed>>
     */
    public function listEnvVars(array $credentials, array $config, string $projectId): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    public function getProjectSettings(array $credentials, array $config, string $projectId): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function deleteDeployment(array $credentials, array $config, string $projectId, string $deploymentId): void;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $payload
     * @return array{project_id: string, project_name: string, deployment_id: string|null, status: string, url: string|null}
     */
    public function createProjectAndDeploy(array $credentials, array $config, array $payload): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function updateProjectSettings(array $credentials, array $config, string $projectId, array $payload): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function saveEnvVar(array $credentials, array $config, string $projectId, array $payload): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function deleteEnvVar(array $credentials, array $config, string $projectId, string $envId): void;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    public function getUsage(array $credentials, array $config = []): array;
}
