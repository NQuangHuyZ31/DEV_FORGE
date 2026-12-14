<?php

declare(strict_types=1);

namespace Modules\ApiClient\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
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

    public function createFolder(int $userId, string $name): ApiFolder;

    public function renameFolder(ApiFolder $folder, string $name): ApiFolder;

    public function reassignRequests(int $userId, int $fromFolderId, int $toFolderId): void;

    public function deleteFolder(ApiFolder $folder): void;

    public function findRequestForUser(int $userId, int $requestId): ?ApiSavedRequest;

    /**
     * @param array<string, mixed> $attributes
     */
    public function saveRequest(int $userId, array $attributes, ?int $requestId = null): ApiSavedRequest;

    public function deleteRequest(ApiSavedRequest $savedRequest): void;
}
