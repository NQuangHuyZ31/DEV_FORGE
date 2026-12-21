<?php

declare(strict_types=1);

namespace Modules\ApiClient\Repositories;

use Illuminate\Database\Eloquent\Collection;
use Modules\ApiClient\Models\ApiEnvironment;
use Modules\ApiClient\Models\ApiFolder;
use Modules\ApiClient\Models\ApiSavedRequest;
use Modules\ApiClient\Repositories\Interfaces\ApiCollectionRepositoryInterface;
use Modules\Core\Repositories\BaseRepository;

class ApiCollectionRepository extends BaseRepository implements ApiCollectionRepositoryInterface
{
    public function __construct(
        ApiFolder $model,
        private readonly ApiSavedRequest $savedRequestModel,
        private readonly ApiEnvironment $environmentModel,
    ) {
        parent::__construct($model);
    }

    public function getFoldersForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->orderBy('id')
            ->get();
    }

    public function getRequestsForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->savedRequestModel, $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findFolderForUser(int $userId, int $folderId): ?ApiFolder
    {
        /** @var ApiFolder|null $folder */
        $folder = $this->findOwnedByUser($this->model, $userId, $folderId);

        return $folder;
    }

    public function createFolder(int $userId, string $name, ?int $parentId = null): ApiFolder
    {
        /** @var ApiFolder $folder */
        $folder = $this->create([
            'user_id' => $userId,
            'parent_id' => $parentId,
            'name' => $name,
        ]);

        return $folder;
    }

    public function renameFolder(ApiFolder $folder, string $name): ApiFolder
    {
        $folder->update(['name' => $name]);

        return $folder->refresh();
    }

    public function reassignChildFolders(int $userId, int $fromFolderId, ?int $toParentId): void
    {
        $this->queryOwnedByUser($this->model, $userId)
            ->where('parent_id', $fromFolderId)
            ->update(['parent_id' => $toParentId]);
    }

    public function reassignRequests(int $userId, int $fromFolderId, int $toFolderId): void
    {
        $this->queryOwnedByUser($this->savedRequestModel, $userId)
            ->where('folder_id', $fromFolderId)
            ->update(['folder_id' => $toFolderId]);
    }

    public function deleteFolder(ApiFolder $folder): void
    {
        $folder->delete();
    }

    public function findRequestForUser(int $userId, int $requestId): ?ApiSavedRequest
    {
        /** @var ApiSavedRequest|null $savedRequest */
        $savedRequest = $this->findOwnedByUser($this->savedRequestModel, $userId, $requestId);

        return $savedRequest;
    }

    public function saveRequest(int $userId, array $attributes, ?int $requestId = null): ApiSavedRequest
    {
        /** @var ApiSavedRequest $saved */
        $saved = $this->saveOwnedByUser($this->savedRequestModel, $userId, $attributes, $requestId);

        return $saved;
    }

    public function deleteRequest(ApiSavedRequest $savedRequest): void
    {
        $savedRequest->delete();
    }

    public function getEnvironmentsForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->environmentModel, $userId)
            ->orderBy('id')
            ->get();
    }

    public function saveEnvironment(int $userId, array $attributes, ?int $envId = null): ApiEnvironment
    {
        /** @var ApiEnvironment $saved */
        $saved = $this->saveOwnedByUser($this->environmentModel, $userId, $attributes, $envId);

        return $saved;
    }

    public function activateEnvironment(int $userId, int $envId): ?ApiEnvironment
    {
        $target = $this->findEnvironmentForUser($userId, $envId);
        if (! $target instanceof ApiEnvironment) {
            return null;
        }

        $this->queryOwnedByUser($this->environmentModel, $userId)
            ->where('id', '!=', $envId)
            ->update(['is_active' => false]);
        if (! $target->is_active) {
            $target->update(['is_active' => true]);
        }

        return $target->refresh();
    }

    public function deleteEnvironment(int $userId, int $envId): bool
    {
        return $this->deleteOwnedByUser($this->environmentModel, $userId, $envId);
    }

    private function findEnvironmentForUser(int $userId, int $envId): ?ApiEnvironment
    {
        /** @var ApiEnvironment|null $environment */
        $environment = $this->findOwnedByUser($this->environmentModel, $userId, $envId);

        return $environment;
    }
}
