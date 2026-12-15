<?php

declare(strict_types=1);

namespace Modules\ApiClient\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
use Modules\ApiClient\Models\ApiEnvironment;
use Modules\ApiClient\Models\ApiFolder;
use Modules\ApiClient\Models\ApiSavedRequest;

interface ApiCollectionRepositoryInterface
{
    /**
     * @return Collection<int, ApiFolder>
     */
    public function getFoldersForUser(int $userId): Collection;

    /**
     * @return Collection<int, ApiSavedRequest>
     */
    public function getRequestsForUser(int $userId): Collection;

    public function findFolderForUser(int $userId, int $folderId): ?ApiFolder;

    public function createFolder(int $userId, string $name, ?int $parentId = null): ApiFolder;

    public function renameFolder(ApiFolder $folder, string $name): ApiFolder;

    public function reassignChildFolders(int $userId, int $fromFolderId, ?int $toParentId): void;

    public function reassignRequests(int $userId, int $fromFolderId, int $toFolderId): void;

    public function deleteFolder(ApiFolder $folder): void;

    public function findRequestForUser(int $userId, int $requestId): ?ApiSavedRequest;

    /**
     * @param array<string, mixed> $attributes
     */
    public function saveRequest(int $userId, array $attributes, ?int $requestId = null): ApiSavedRequest;

    public function deleteRequest(ApiSavedRequest $savedRequest): void;

    /**
     * @return Collection<int, ApiEnvironment>
     */
    public function getEnvironmentsForUser(int $userId): Collection;

    /**
     * @param array<string, mixed> $attributes
     */
    public function saveEnvironment(int $userId, array $attributes, ?int $envId = null): ApiEnvironment;

    public function activateEnvironment(int $userId, int $envId): ?ApiEnvironment;

    public function deleteEnvironment(int $userId, int $envId): bool;
}
