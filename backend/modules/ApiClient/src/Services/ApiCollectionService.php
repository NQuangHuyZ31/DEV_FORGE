<?php

declare(strict_types=1);

namespace Modules\ApiClient\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Modules\ApiClient\Models\ApiFolder;
use Modules\ApiClient\Models\ApiSavedRequest;
use Modules\ApiClient\Repositories\Interfaces\ApiCollectionRepositoryInterface;

class ApiCollectionService
{
    public function __construct(
        private readonly ApiCollectionRepositoryInterface $repository,
    ) {}

    /**
     * @return array{folders: array<int, array<string, mixed>>, requests: array<int, array<string, mixed>>}
     */
    public function getStoreForUser(User $user): array
    {
        $folders = $this->repository->getFoldersForUser($user->id);
        if ($folders->isEmpty()) {
            $this->repository->createFolder($user->id, 'General');
            $folders = $this->repository->getFoldersForUser($user->id);
        }

        $requests = $this->repository->getRequestsForUser($user->id);

        return [
            'folders' => $folders->map(fn (ApiFolder $f): array => $this->formatFolder($f))->all(),
            'requests' => $requests->map(fn (ApiSavedRequest $r): array => $this->formatRequest($r))->all(),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function createFolder(User $user, string $name, ?int $parentId = null): ?array
    {
        if ($parentId !== null && ! $this->repository->findFolderForUser($user->id, $parentId) instanceof ApiFolder) {
            return null;
        }

        $folder = $this->repository->createFolder($user->id, trim($name), $parentId);

        return $this->formatFolder($folder);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function renameFolder(User $user, int $folderId, string $name): ?array
    {
        $folder = $this->repository->findFolderForUser($user->id, $folderId);
        if (! $folder instanceof ApiFolder) {
            return null;
        }

        return $this->formatFolder($this->repository->renameFolder($folder, trim($name)));
    }

    public function deleteFolder(User $user, int $folderId): bool
    {
        $folders = $this->repository->getFoldersForUser($user->id);
        if ($folders->count() <= 1) {
            return false;
        }

        $target = $folders->firstWhere('id', $folderId);
        $fallback = $folders->first(fn (ApiFolder $f): bool => $f->id !== $folderId);
        if (! $target instanceof ApiFolder || ! $fallback instanceof ApiFolder) {
            return false;
        }

        DB::transaction(function () use ($user, $target, $fallback): void {
            $this->repository->reassignChildFolders($user->id, $target->id, $target->parent_id);
            $this->repository->reassignRequests($user->id, $target->id, $fallback->id);
            $this->repository->deleteFolder($target);
        });

        return true;
    }

    /**
     * @param array<string, mixed> $validated
     * @return array<string, mixed>|null
     */
    public function saveRequest(User $user, array $validated): ?array
    {
        $folderId = (int) $validated['folder_id'];
        $folder = $this->repository->findFolderForUser($user->id, $folderId);
        if (! $folder instanceof ApiFolder) {
            return null;
        }

        $saved = $this->repository->saveRequest(
            $user->id,
            [
                'folder_id' => $folderId,
                'name' => trim((string) $validated['name']),
                'method' => (string) $validated['method'],
                'url' => (string) $validated['url'],
                'payload' => $validated['payload'] ?? [],
            ],
            isset($validated['id']) ? (int) $validated['id'] : null,
        );

        return $this->formatRequest($saved);
    }

    public function deleteRequest(User $user, int $requestId): bool
    {
        $saved = $this->repository->findRequestForUser($user->id, $requestId);
        if (! $saved instanceof ApiSavedRequest) {
            return false;
        }

        $this->repository->deleteRequest($saved);

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatFolder(ApiFolder $folder): array
    {
        return [
            'id' => (string) $folder->id,
            'name' => $folder->name,
            'parentId' => $folder->parent_id !== null ? (string) $folder->parent_id : null,
            'createdAt' => $folder->created_at?->toISOString() ?? now()->toISOString(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatRequest(ApiSavedRequest $saved): array
    {
        $payload = is_array($saved->payload) ? $saved->payload : [];

        return [
            'id' => (string) $saved->id,
            'name' => $saved->name,
            'folderId' => (string) $saved->folder_id,
            'updatedAt' => $saved->updated_at?->toISOString() ?? now()->toISOString(),
            'request' => [
                'method' => $saved->method,
                'url' => $saved->url,
                'params' => $payload['params'] ?? [],
                'headers' => $payload['headers'] ?? [],
                'bodyType' => $payload['bodyType'] ?? 'none',
                'bodyContent' => $payload['bodyContent'] ?? '',
                'auth' => $payload['auth'] ?? ['type' => 'none'],
                'timeoutMs' => $payload['timeoutMs'] ?? 30000,
                'useProxy' => (bool) ($payload['useProxy'] ?? false),
            ],
        ];
    }
}
