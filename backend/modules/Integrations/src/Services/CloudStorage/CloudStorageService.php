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
