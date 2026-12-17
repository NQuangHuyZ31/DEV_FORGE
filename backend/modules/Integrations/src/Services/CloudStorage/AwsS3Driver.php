<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/**
 * AWS S3 and S3-compatible (R2, MinIO, Spaces) cloud storage driver.
 */
class AwsS3Driver implements CloudStorageDriverInterface
{
    public function provider(): string
    {
        return 'aws_s3';
    }

    public function verify(array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        if ($bucket === '' || $region === '') {
            throw new RuntimeException('AWS S3 bucket and region are required.', 422);
        }

        try {
            $disk = $this->buildDisk($credentials, $config);
            $prefix = $this->normalizePrefix((string) ($config['prefix'] ?? ''));
            $disk->files($prefix);
        } catch (Throwable $e) {
            throw new RuntimeException('Unable to connect to AWS S3 bucket: '.$e->getMessage(), 422, $e);
        }

        return [
            'account_label' => "{$bucket} ({$region})",
            'metadata' => [
                'region' => $region,
                'bucket' => $bucket,
                'prefix' => $this->normalizePrefix((string) ($config['prefix'] ?? 'devforge')),
                'endpoint' => $this->nullableTrim($config['endpoint'] ?? null),
                'public_url' => $this->nullableTrim($config['public_url'] ?? null),
            ],
        ];
    }

    public function upload(UploadedFile $file, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $prefix = $this->normalizePrefix((string) ($config['prefix'] ?? 'devforge'));

        $originalName = $file->getClientOriginalName() ?: 'image.png';
        $safeBase = Str::slug(pathinfo($originalName, PATHINFO_FILENAME)) ?: 'image';
        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
        $dateSegment = now()->format('Y/m');
        $key = ltrim("{$prefix}/{$dateSegment}/".Str::uuid()."-{$safeBase}.{$ext}", '/');
        $mimeType = $file->getMimeType() ?: 'application/octet-stream';

        try {
            $disk = $this->buildDisk($credentials, $config);
            $stream = fopen($file->getRealPath(), 'rb');
            if ($stream === false) {
                throw new RuntimeException('Unable to read uploaded file.', 422);
            }

            try {
                $disk->put($key, $stream, [
                    'visibility' => 'public',
                    'ContentType' => $mimeType,
                ]);
            } finally {
                if (is_resource($stream)) {
                    fclose($stream);
                }
            }
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to upload image to AWS S3.', 502, $e);
        }

        return [
            'bucket' => $bucket,
            'object_key' => $key,
            'url' => $this->buildPublicUrl($key, $bucket, $region, $config),
            'filename' => $originalName,
            'mime_type' => $mimeType,
            'size_bytes' => (int) ($file->getSize() ?? 0),
        ];
    }

    public function delete(string $objectKey, array $credentials, array $config): void
    {
        try {
            $this->buildDisk($credentials, $config)->delete($objectKey);
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to delete image from AWS S3.', 502, $e);
        }
    }

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    private function buildDisk(array $credentials, array $config): Filesystem
    {
        $accessKey = trim((string) ($credentials['access_key_id'] ?? ''));
        $secretKey = trim((string) ($credentials['secret_access_key'] ?? ''));
        if ($accessKey === '' || $secretKey === '') {
            throw new RuntimeException('AWS S3 access key and secret key are required.', 422);
        }

        $endpoint = $this->nullableTrim($config['endpoint'] ?? null);
        $diskConfig = [
            'driver' => 's3',
            'key' => $accessKey,
            'secret' => $secretKey,
            'region' => trim((string) ($config['region'] ?? 'us-east-1')),
            'bucket' => trim((string) ($config['bucket'] ?? '')),
            'throw' => true,
        ];

        if ($endpoint !== null) {
            $diskConfig['endpoint'] = $endpoint;
            $diskConfig['use_path_style_endpoint'] = true;
        }

        return Storage::build($diskConfig);
    }

    /** @param array<string, mixed> $config */
    private function buildPublicUrl(string $key, string $bucket, string $region, array $config): string
    {
        $publicUrl = $this->nullableTrim($config['public_url'] ?? null);
        if ($publicUrl !== null) {
            return rtrim($publicUrl, '/').'/'.$key;
        }

        $endpoint = $this->nullableTrim($config['endpoint'] ?? null);
        if ($endpoint !== null) {
            return rtrim($endpoint, '/')."/{$bucket}/{$key}";
        }

        return "https://{$bucket}.s3.{$region}.amazonaws.com/{$key}";
    }

    private function normalizePrefix(string $prefix): string
    {
        return trim($prefix, '/');
    }

    private function nullableTrim(mixed $value): ?string
    {
        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }
}
