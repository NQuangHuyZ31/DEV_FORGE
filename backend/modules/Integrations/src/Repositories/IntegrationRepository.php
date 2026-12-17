<?php

declare(strict_types=1);

namespace Modules\Integrations\Repositories;

use Illuminate\Support\Collection;
use Modules\Integrations\Models\PinnedIntegrationResource;
use Modules\Integrations\Models\UserIntegration;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;

class IntegrationRepository implements IntegrationRepositoryInterface
{
    public function listConnectionsForUser(int $userId): Collection
    {
        return UserIntegration::query()
            ->where('user_id', $userId)
            ->orderBy('provider')
            ->get();
    }

    public function findConnection(int $userId, string $provider): ?UserIntegration
    {
        return UserIntegration::query()
            ->where('user_id', $userId)
            ->where('provider', $provider)
            ->first();
    }

    public function upsertConnection(
        int $userId,
        string $provider,
        string $encryptedToken,
        ?string $accountUsername = null,
        array $metadata = [],
    ): UserIntegration {
        return UserIntegration::query()->updateOrCreate(
            ['user_id' => $userId, 'provider' => $provider],
            [
                'encrypted_token' => $encryptedToken,
                'account_username' => $accountUsername,
                'metadata' => $metadata,
            ],
        );
    }

    public function deleteConnection(int $userId, string $provider): bool
    {
        return UserIntegration::query()
            ->where('user_id', $userId)
            ->where('provider', $provider)
            ->delete() > 0;
    }

    public function listPinnedResources(int $userId, ?string $provider = null): Collection
    {
        $query = PinnedIntegrationResource::query()->where('user_id', $userId);
        if ($provider !== null && $provider !== '') {
            $query->where('provider', $provider);
        }

        return $query->orderByDesc('updated_at')->get();
    }

    public function upsertPinnedResource(
        int $userId,
        string $provider,
        string $resourceKey,
        ?string $label = null,
        array $metadata = [],
    ): PinnedIntegrationResource {
        return PinnedIntegrationResource::query()->updateOrCreate(
            ['user_id' => $userId, 'provider' => $provider, 'resource_key' => $resourceKey],
            ['label' => $label, 'metadata' => $metadata],
        );
    }

    public function deletePinnedResource(int $userId, int $resourceId): bool
    {
        return PinnedIntegrationResource::query()
            ->where('user_id', $userId)
            ->where('id', $resourceId)
            ->delete() > 0;
    }
}
