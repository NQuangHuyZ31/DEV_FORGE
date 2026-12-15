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
    ) {
        parent::__construct($model);
    }

    public function getFoldersForUser(int $userId): Collection
    {
        return $this->query()
            ->where('user_id', $userId)
            ->orderBy('id')
            ->get();
    }

    public function getRequestsForUser(int $userId): Collection
    {
        return $this->savedRequestModel->newQuery()
            ->where('user_id', $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findFolderForUser(int $userId, int $folderId): ?ApiFolder
    {
        /** @var ApiFolder|null $folder */
        $folder = $this->query()
            ->where('user_id', $userId)
            ->where('id', $folderId)
            ->first();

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
        ApiFolder::query()
            ->where('user_id', $userId)
            ->where('parent_id', $fromFolderId)
            ->update(['parent_id' => $toParentId]);
    }

    public function reassignRequests(int $userId, int $fromFolderId, int $toFolderId): void
    {
        $this->savedRequestModel->newQuery()
            ->where('user_id', $userId)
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
        $savedRequest = $this->savedRequestModel->newQuery()
            ->where('user_id', $userId)
            ->where('id', $requestId)
            ->first();

        return $savedRequest;
    }

    public function saveRequest(int $userId, array $attributes, ?int $requestId = null): ApiSavedRequest
    {
        if ($requestId !== null) {
            $existing = $this->findRequestForUser($userId, $requestId);
            if ($existing instanceof ApiSavedRequest) {
                $existing->update($attributes);

                return $existing->refresh();
            }
        }

        /** @var ApiSavedRequest $created */
        $created = $this->savedRequestModel->newQuery()->create([
            ...$attributes,
            'user_id' => $userId,
        ]);

        return $created;
    }

    public function deleteRequest(ApiSavedRequest $savedRequest): void
    {
        $savedRequest->delete();
    }

    public function getEnvironmentsForUser(int $userId): Collection
    {
        return ApiEnvironment::query()->where('user_id', $userId)->orderBy('id')->get();
    }

    public function saveEnvironment(int $userId, array $attributes, ?int $envId = null): ApiEnvironment
    {
        if ($envId !== null) {
            $existing = ApiEnvironment::query()->where('user_id', $userId)->where('id', $envId)->first();
            if ($existing instanceof ApiEnvironment) {
                $existing->update($attributes);

                return $existing->refresh();
            }
        }

        return ApiEnvironment::query()->create([...$attributes, 'user_id' => $userId]);
    }

    public function activateEnvironment(int $userId, int $envId): ?ApiEnvironment
    {
        $target = ApiEnvironment::query()->where('user_id', $userId)->where('id', $envId)->first();
        if (! $target instanceof ApiEnvironment) {
            return null;
        }

        ApiEnvironment::query()
            ->where('user_id', $userId)
            ->where('id', '!=', $envId)
            ->update(['is_active' => false]);
        if (! $target->is_active) {
            $target->update(['is_active' => true]);
        }

        return $target->refresh();
    }

    public function deleteEnvironment(int $userId, int $envId): bool
    {
        $target = ApiEnvironment::query()->where('user_id', $userId)->where('id', $envId)->first();
        if (! $target instanceof ApiEnvironment) {
            return false;
        }

        $target->delete();

        return true;
    }
}
