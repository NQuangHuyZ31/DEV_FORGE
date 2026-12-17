<?php

declare(strict_types=1);

namespace Modules\Integrations\Repositories;

use Illuminate\Support\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Integrations\Models\PinnedIntegrationResource;
use Modules\Integrations\Models\UserIntegration;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;

class IntegrationRepository extends BaseRepository implements IntegrationRepositoryInterface
{
    public function __construct(
        UserIntegration $model,
        private readonly PinnedIntegrationResource $pinnedModel,
    ) {
        parent::__construct($model);
    }

    public function listConnectionsForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->orderBy('provider')
            ->get();
    }

    public function findConnection(int $userId, string $provider): ?UserIntegration
    {
        /** @var UserIntegration|null $conn */
        $conn = $this->queryOwnedByUser($this->model, $userId)
            ->where('provider', $provider)
            ->first();

        return $conn;
    }

    public function upsertConnection(
        int $userId,
        string $provider,
        string $encryptedToken,
        ?string $accountUsername = null,
        array $metadata = [],
    ): UserIntegration {
        /** @var UserIntegration $conn */
        $conn = $this->query()->updateOrCreate(
            ['user_id' => $userId, 'provider' => $provider],
            [
                'encrypted_token' => $encryptedToken,
                'account_username' => $accountUsername,
                'metadata' => $metadata,
            ],
        );

        return $conn;
    }

    public function deleteConnection(int $userId, string $provider): bool
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->where('provider', $provider)
            ->delete() > 0;
    }

    public function listPinnedResources(int $userId, ?string $provider = null): Collection
    {
        $query = $this->queryOwnedByUser($this->pinnedModel, $userId);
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
        /** @var PinnedIntegrationResource $res */
        $res = $this->pinnedModel->newQuery()->updateOrCreate(
            ['user_id' => $userId, 'provider' => $provider, 'resource_key' => $resourceKey],
            ['label' => $label, 'metadata' => $metadata],
        );

        return $res;
    }

    public function deletePinnedResource(int $userId, int $resourceId): bool
    {
        $existing = $this->findOwnedByUser($this->pinnedModel, $userId, $resourceId);
        if (! $existing instanceof PinnedIntegrationResource) {
            return false;
        }

        return (bool) $existing->delete();
    }
}
