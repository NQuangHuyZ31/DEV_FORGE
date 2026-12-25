<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use RuntimeException;

/**
 * Resolves cloud storage drivers by provider key.
 */
class CloudStorageManager
{
    /** @var array<string, CloudStorageDriverInterface> */
    private array $drivers;

    public function __construct(
        AwsS3Driver $s3Driver,
        CloudinaryDriver $cloudinaryDriver,
        GoogleDriveDriver $googleDriveDriver,
    ) {
        $this->drivers = [
            $s3Driver->provider() => $s3Driver,
            $cloudinaryDriver->provider() => $cloudinaryDriver,
            $googleDriveDriver->provider() => $googleDriveDriver,
        ];
    }

    /** @return list<string> */
    public function supportedProviders(): array
    {
        return array_keys($this->drivers);
    }

    public function supports(string $provider): bool
    {
        return isset($this->drivers[$provider]);
    }

    public function driver(string $provider): CloudStorageDriverInterface
    {
        if (! isset($this->drivers[$provider])) {
            throw new RuntimeException("Unsupported cloud storage provider: {$provider}.", 422);
        }

        return $this->drivers[$provider];
    }
}
