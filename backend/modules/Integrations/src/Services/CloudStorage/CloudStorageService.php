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

    /** @return array<string, mixed> */
    public function uploadForUser(
        User $user,
        string $provider,
        UploadedFile $file,
        ?int $width = null,
        ?int $height = null,
    ): array {
        $connection = $this->registry->getCloudConnection($user, $provider);
        if ($connection === null) {
            throw new RuntimeException("Cloud storage provider '{$provider}' is not connected.", 422);
        }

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
