<?php

declare(strict_types=1);

namespace Modules\ApiClient\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Modules\ApiClient\Models\ApiEnvironment;
use Modules\ApiClient\Repositories\Interfaces\ApiCollectionRepositoryInterface;

class ApiEnvironmentService
{
    public function __construct(
        private readonly ApiCollectionRepositoryInterface $repository,
    ) {}

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listForUser(User $user): array
    {
        $envs = $this->repository->getEnvironmentsForUser($user->id);
        if ($envs->isEmpty()) {
            $this->repository->saveEnvironment($user->id, [
                'name' => 'Default',
                'variables' => [['id' => 'env-1', 'key' => 'baseUrl', 'value' => 'https://jsonplaceholder.typicode.com', 'enabled' => true]],
                'is_active' => true,
            ]);
            $envs = $this->repository->getEnvironmentsForUser($user->id);
        }

        return $envs->map(fn (ApiEnvironment $e): array => $this->format($e))->all();
    }

    /**
     * @param array<string, mixed> $validated
     * @return array<string, mixed>
     */
    public function save(User $user, array $validated): array
    {
        $saved = DB::transaction(function () use ($user, $validated): ApiEnvironment {
            $env = $this->repository->saveEnvironment(
                $user->id,
                [
                    'name' => trim((string) $validated['name']),
                    'variables' => $validated['variables'] ?? [],
                    'is_active' => (bool) ($validated['is_active'] ?? false),
                ],
                isset($validated['id']) ? (int) $validated['id'] : null,
            );

            if ($env->is_active) {
                $env = $this->repository->activateEnvironment($user->id, $env->id) ?? $env;
            }

            return $env;
        });

        return $this->format($saved);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function activate(User $user, int $envId): ?array
    {
        $env = $this->repository->activateEnvironment($user->id, $envId);

        return $env instanceof ApiEnvironment ? $this->format($env) : null;
    }

    public function delete(User $user, int $envId): bool
    {
        return $this->repository->deleteEnvironment($user->id, $envId);
    }

    /**
     * @return array<string, mixed>
     */
    private function format(ApiEnvironment $env): array
    {
        return [
            'id' => (string) $env->id,
            'name' => $env->name,
            'variables' => is_array($env->variables) ? $env->variables : [],
            'isActive' => (bool) $env->is_active,
        ];
    }
}
