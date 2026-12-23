<?php

declare(strict_types=1);

namespace Modules\Integrations\Repositories\Interfaces;

use Illuminate\Support\Collection;
use Modules\Integrations\Models\PinnedIntegrationResource;
use Modules\Integrations\Models\SavedCloudImage;
use Modules\Integrations\Models\UserIntegration;

interface IntegrationRepositoryInterface
{
    /** @return Collection<int, UserIntegration> */
    public function listConnectionsForUser(int $userId): Collection;

    public function findConnection(int $userId, string $provider): ?UserIntegration;

    public function findSentryConnectionByWebhookToken(string $token): ?UserIntegration;

    /** @param array<string, mixed> $metadata */
    public function upsertConnection(
        int $userId,
        string $provider,
        string $encryptedToken,
        ?string $accountUsername = null,
        array $metadata = [],
    ): UserIntegration;

    public function deleteConnection(int $userId, string $provider): bool;

    /** @return Collection<int, PinnedIntegrationResource> */
    public function listPinnedResources(int $userId, ?string $provider = null): Collection;

    /** @param array<string, mixed> $metadata */
    public function upsertPinnedResource(
        int $userId,
        string $provider,
        string $resourceKey,
        ?string $label = null,
        array $metadata = [],
    ): PinnedIntegrationResource;

    public function deletePinnedResource(int $userId, int $resourceId): bool;

    /** @return Collection<int, SavedCloudImage> */
    public function listSavedImages(int $userId, ?string $provider = null): Collection;

    public function findSavedImage(int $userId, int $imageId): ?SavedCloudImage;

    /** @param array<string, mixed> $attributes */
    public function createSavedImage(int $userId, array $attributes): SavedCloudImage;

    public function deleteSavedImage(int $userId, int $imageId): bool;
}
