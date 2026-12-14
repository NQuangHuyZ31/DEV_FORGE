<?php

declare(strict_types=1);

namespace Modules\ApiClient\Repositories;

use Illuminate\Database\Eloquent\Collection;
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

    public function createFolder(int $userId, string $name): ApiFolder
    {
        /** @var ApiFolder $folder */
        $folder = $this->create([
            'user_id' => $userId,
            'name' => $name,
        ]);

        return $folder;
    }

    public function renameFolder(ApiFolder $folder, string $name): ApiFolder
    {
        $folder->update(['name' => $name]);

        return $folder->refresh();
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
}
