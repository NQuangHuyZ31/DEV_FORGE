<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Modules\Integrations\Models\SavedCloudImage;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;
use Modules\Integrations\Services\IntegrationRegistryService;
use RuntimeException;

/**
 * Coordinates cloud image uploads, saved URL persistence, and deletion per user.
 */
class CloudStorageService
{
    public function __construct(
        private readonly IntegrationRegistryService $registry,
        private readonly IntegrationRepositoryInterface $repository,
        private readonly CloudStorageManager $manager,
    ) {}

    /** @return list<array<string, mixed>> */
    public function listImagesForUser(User $user, ?string $provider = null): array
    {
        return $this->repository->listSavedImages((int) $user->id, $provider)
            ->map(fn (SavedCloudImage $image): array => $this->formatImage($image))
            ->values()
            ->all();
    }

    /**
     * @param  array{filename: string, mime_type: string, size_bytes: int}  $meta
     * @return array<string, mixed>
     */
    public function presignForUser(User $user, string $provider, array $meta): array
    {
        $connection = $this->requireCloudConnection($user, $provider);

        return $this->manager->driver($provider)->presign(
            $meta,
            $connection['credentials'],
            $connection['config'],
        );
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @return array<string, mixed>
     */
    public function confirmForUser(User $user, array $attributes): array
    {
        $provider = (string) $attributes['provider'];
        $this->requireCloudConnection($user, $provider);

        $saved = $this->repository->createSavedImage((int) $user->id, [
            'provider' => $provider,
            'bucket' => (string) $attributes['bucket'],
            'object_key' => (string) $attributes['object_key'],
            'url' => (string) $attributes['url'],
            'filename' => (string) $attributes['filename'],
            'mime_type' => (string) $attributes['mime_type'],
            'size_bytes' => (int) $attributes['size_bytes'],
            'width' => isset($attributes['width']) ? (int) $attributes['width'] : null,
            'height' => isset($attributes['height']) ? (int) $attributes['height'] : null,
        ]);

        return $this->formatImage($saved);
    }

    /** @return array<string, mixed> */
    public function uploadForUser(
        User $user,
        string $provider,
        UploadedFile $file,
        ?int $width = null,
        ?int $height = null,
    ): array {
        $connection = $this->requireCloudConnection($user, $provider);

        $uploaded = $this->manager->driver($provider)->upload(
            $file,
            $connection['credentials'],
            $connection['config'],
        );

        $saved = $this->repository->createSavedImage((int) $user->id, [
            'provider' => $provider,
            'bucket' => $uploaded['bucket'],
            'object_key' => $uploaded['object_key'],
            'url' => $uploaded['url'],
            'filename' => $uploaded['filename'],
            'mime_type' => $uploaded['mime_type'],
            'size_bytes' => $uploaded['size_bytes'],
            'width' => $width,
            'height' => $height,
        ]);

        return $this->formatImage($saved);
    }

    public function deleteImageForUser(User $user, int $imageId, bool $deleteRemote = true): bool
    {
        $image = $this->repository->findSavedImage((int) $user->id, $imageId);
        if (! $image) {
            return false;
        }

        if ($deleteRemote) {
            $connection = $this->registry->getCloudConnection($user, $image->provider);
            if ($connection !== null) {
                $this->manager->driver($image->provider)->delete(
                    $image->object_key,
                    $connection['credentials'],
                    $connection['config'],
                );
            }
        }

        return $this->repository->deleteSavedImage((int) $user->id, $imageId);
    }

    /**
     * @param  list<int>  $imageIds
     */
    public function bulkDeleteImagesForUser(User $user, array $imageIds, bool $deleteRemote = true): int
    {
        $deletedCount = 0;
        foreach (array_values(array_unique($imageIds)) as $id) {
            if ($this->deleteImageForUser($user, (int) $id, $deleteRemote)) {
                $deletedCount++;
            }
        }

        return $deletedCount;
    }

    /** @return array{folder: string, folders: list<array{name: string, path: string}>, files: list<array<string, mixed>>} */
    public function browseForUser(User $user, string $provider, string $folder = ''): array
    {
        $connection = $this->requireCloudConnection($user, $provider);

        return $this->manager->driver($provider)->browse(
            trim($folder, '/'),
            $connection['credentials'],
            $connection['config'],
        );
    }

    /**
     * @param  list<array{object_key: string, name: string, url: string, mime_type?: string|null}>  $items
     * @return array{transferred: int, failed: int, mode: string, errors: list<string>}
     */
    public function transferForUser(
        User $user,
        string $sourceProvider,
        string $targetProvider,
        string $targetFolder,
        string $mode,
        array $items,
    ): array {
        $srcConn = $this->requireCloudConnection($user, $sourceProvider);
        $dstConn = $this->requireCloudConnection($user, $targetProvider);
        $srcDriver = $this->manager->driver($sourceProvider);
        $dstDriver = $this->manager->driver($targetProvider);

        $transferred = 0;
        $failed = 0;
        $errors = [];
        $cleanTarget = trim($targetFolder, '/');

        foreach ($items as $item) {
            try {
                $bytes = $srcDriver->downloadContent(
                    (string) $item['object_key'],
                    (string) $item['url'],
                    $srcConn['credentials'],
                    $srcConn['config'],
                );
                $uploaded = $dstDriver->uploadToFolder(
                    $bytes,
                    (string) $item['name'],
                    (string) ($item['mime_type'] ?? 'application/octet-stream'),
                    $cleanTarget,
                    $dstConn['credentials'],
                    $dstConn['config'],
                );
                $this->repository->createSavedImage((int) $user->id, [
                    'provider' => $targetProvider,
                    'bucket' => $uploaded['bucket'],
                    'object_key' => $uploaded['object_key'],
                    'url' => $uploaded['url'],
                    'filename' => $uploaded['filename'],
                    'mime_type' => $uploaded['mime_type'],
                    'size_bytes' => $uploaded['size_bytes'],
                ]);
                if ($mode === 'move') {
                    $srcDriver->delete((string) $item['object_key'], $srcConn['credentials'], $srcConn['config']);
                }
                $transferred++;
            } catch (\Throwable $e) {
                $failed++;
                if (count($errors) < 5) {
                    $errors[] = "{$item['name']}: {$e->getMessage()}";
                }
            }
        }

        if ($transferred === 0 && $failed > 0) {
            throw new RuntimeException($errors[0] ?? 'Cloud transfer failed for all files.', 422);
        }

        return ['transferred' => $transferred, 'failed' => $failed, 'mode' => $mode, 'errors' => $errors];
    }

    /** @return array{copied: int, skipped: int, failed: int, total_source: int, errors: list<string>} */
    public function syncForUser(
        User $user,
        string $sourceProvider,
        string $sourceFolder,
        string $targetProvider,
        string $targetFolder,
    ): array {
        $srcList = $this->browseForUser($user, $sourceProvider, $sourceFolder);
        $dstList = $this->browseForUser($user, $targetProvider, $targetFolder);

        $existingSignatures = [];
        foreach ($dstList['files'] as $file) {
            $existingSignatures[strtolower((string) $file['name']).':'.(int) $file['size_bytes']] = true;
        }

        $missing = [];
        $skipped = 0;
        foreach ($srcList['files'] as $file) {
            $sig = strtolower((string) $file['name']).':'.(int) $file['size_bytes'];
            if (isset($existingSignatures[$sig])) {
                $skipped++;
                continue;
            }
            $missing[] = $file;
        }

        $batch = array_slice($missing, 0, 20);
        if ($batch === []) {
            return ['copied' => 0, 'skipped' => $skipped, 'failed' => 0, 'total_source' => count($srcList['files']), 'errors' => []];
        }

        $res = $this->transferForUser($user, $sourceProvider, $targetProvider, $targetFolder, 'copy', $batch);

        return [
            'copied' => $res['transferred'],
            'skipped' => $skipped,
            'failed' => $res['failed'],
            'total_source' => count($srcList['files']),
            'errors' => $res['errors'],
        ];
    }

    public function deleteRemoteForUser(User $user, string $provider, string $objectKey): void
    {
        $conn = $this->requireCloudConnection($user, $provider);
        $this->manager->driver($provider)->delete($objectKey, $conn['credentials'], $conn['config']);
    }

    public function createFolderForUser(User $user, string $provider, string $folderPath): void
    {
        $conn = $this->requireCloudConnection($user, $provider);
        $this->manager->driver($provider)->createFolder($folderPath, $conn['credentials'], $conn['config']);
    }

    public function deleteFolderForUser(User $user, string $provider, string $folderPath): void
    {
        $conn = $this->requireCloudConnection($user, $provider);
        $this->manager->driver($provider)->deleteFolder($folderPath, $conn['credentials'], $conn['config']);
    }

    /** @return array{object_key: string, name: string, url: string} */
    public function renameFileForUser(User $user, string $provider, string $objectKey, string $newName): array
    {
        $conn = $this->requireCloudConnection($user, $provider);

        return $this->manager->driver($provider)->renameFile($objectKey, $newName, $conn['credentials'], $conn['config']);
    }

    /** @return array<string, mixed> */
    public function statsForUser(User $user, string $provider, ?string $cursor = null): array
    {
        $conn = $this->requireCloudConnection($user, $provider);

        return $this->manager->driver($provider)->stats($conn['credentials'], $conn['config'], $cursor);
    }

    /**
     * @return array{credentials: array<string, mixed>, config: array<string, mixed>}
     */
    private function requireCloudConnection(User $user, string $provider): array
    {
        $connection = $this->registry->getCloudConnection($user, $provider);
        if ($connection === null) {
            throw new RuntimeException("Cloud storage provider '{$provider}' is not connected.", 422);
        }

        return $connection;
    }

    /** @return array<string, mixed> */
    private function formatImage(SavedCloudImage $image): array
    {
        return [
            'id' => $image->id,
            'provider' => $image->provider,
            'bucket' => $image->bucket,
            'object_key' => $image->object_key,
            'url' => $image->url,
            'filename' => $image->filename,
            'mime_type' => $image->mime_type,
            'size_bytes' => $image->size_bytes,
            'width' => $image->width,
            'height' => $image->height,
            'created_at' => $image->created_at?->toIso8601String(),
        ];
    }
}
