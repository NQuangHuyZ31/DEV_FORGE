<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Aws\S3\S3Client;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Modules\Core\Support\SafeUrlValidator;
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
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            Log::warning('AWS S3 bucket verification failed', ['message' => $e->getMessage()]);
            throw new RuntimeException('Unable to connect to AWS S3 bucket. Please verify credentials, region, bucket, and endpoint.', 422);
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

    public function presign(array $meta, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        if (array_key_exists('folder', $meta)) {
            $cleanFolder = $this->normalizePrefix((string) $meta['folder']);
            $safeBase = Str::slug(pathinfo($meta['filename'], PATHINFO_FILENAME)) ?: 'file';
            $ext = strtolower(pathinfo($meta['filename'], PATHINFO_EXTENSION) ?: 'png');
            $key = ltrim(($cleanFolder !== '' ? "{$cleanFolder}/" : '')."{$safeBase}.{$ext}", '/');
        } else {
            $prefix = $this->normalizePrefix((string) ($config['prefix'] ?? 'devforge'));
            $key = $this->buildObjectKey($prefix, $meta['filename']);
        }
        $mimeType = $meta['mime_type'] ?: 'application/octet-stream';

        try {
            $client = $this->buildS3Client($credentials, $config);
            $command = $client->getCommand('PutObject', [
                'Bucket' => $bucket,
                'Key' => $key,
                'ContentType' => $mimeType,
            ]);
            $presigned = $client->createPresignedRequest($command, '+5 minutes');
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to create AWS S3 presigned URL.', 502, $e);
        }

        return [
            'method' => 'PUT',
            'upload_url' => (string) $presigned->getUri(),
            'headers' => ['Content-Type' => $mimeType],
            'fields' => [],
            'bucket' => $bucket,
            'object_key' => $key,
            'final_url' => $this->buildPublicUrl($key, $bucket, $region, $config),
            'expires_in' => 300,
        ];
    }

    public function upload(UploadedFile $file, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $prefix = $this->normalizePrefix((string) ($config['prefix'] ?? 'devforge'));

        $originalName = $file->getClientOriginalName() ?: 'image.png';
        $key = $this->buildObjectKey($prefix, $originalName);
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

    public function browse(string $folder, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $cleanFolder = $this->normalizePrefix($folder);
        $prefix = $cleanFolder !== '' ? "{$cleanFolder}/" : '';

        try {
            $res = $this->buildS3Client($credentials, $config)->listObjectsV2([
                'Bucket' => $bucket,
                'Prefix' => $prefix,
                'Delimiter' => '/',
                'MaxKeys' => 200,
            ]);
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to list AWS S3 folder contents.', 502, $e);
        }

        $folders = [];
        foreach ((array) ($res['CommonPrefixes'] ?? []) as $cp) {
            $path = trim((string) ($cp['Prefix'] ?? ''), '/');
            if ($path === '') {
                continue;
            }
            $folders[] = [
                'name' => basename($path),
                'path' => $path,
            ];
        }

        $files = [];
        foreach ((array) ($res['Contents'] ?? []) as $obj) {
            $mapped = $this->mapS3Object($obj, $prefix, $bucket, $region, $config);
            if ($mapped !== null) {
                $files[] = $mapped;
            }
        }

        return [
            'folder' => $cleanFolder,
            'folders' => $folders,
            'files' => $files,
        ];
    }

    public function stats(array $credentials, array $config, ?string $cursor = null): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $params = [
            'Bucket' => $bucket,
            'MaxKeys' => 1000,
        ];
        if ($cursor !== null && $cursor !== '') {
            $params['ContinuationToken'] = $cursor;
        }

        try {
            $res = $this->buildS3Client($credentials, $config)->listObjectsV2($params);
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to fetch AWS S3 storage stats.', 502, $e);
        }

        $files = [];
        $usedBytes = 0;
        foreach ((array) ($res['Contents'] ?? []) as $obj) {
            $mapped = $this->mapS3Object($obj, '', $bucket, $region, $config);
            if ($mapped !== null) {
                $usedBytes += $mapped['size_bytes'];
                $files[] = $mapped;
            }
        }

        $nextCursor = isset($res['NextContinuationToken']) && is_string($res['NextContinuationToken']) && $res['NextContinuationToken'] !== ''
            ? $res['NextContinuationToken']
            : null;

        return [
            'provider' => $this->provider(),
            'account_label' => "{$bucket} ({$region})",
            'used_bytes' => $usedBytes,
            'quota_bytes' => null,
            'file_count' => count($files),
            'truncated' => (bool) ($res['IsTruncated'] ?? false),
            'next_cursor' => $nextCursor,
            'details' => [
                'bucket' => $bucket,
                'region' => $region,
                'prefix' => $this->normalizePrefix((string) ($config['prefix'] ?? '')),
            ],
            'files' => $files,
        ];
    }

    /**
     * @param  array<string, mixed>  $obj
     * @param  array<string, mixed>  $config
     * @return array{object_key: string, name: string, url: string, size_bytes: int, mime_type: string, updated_at: string|null}|null
     */
    private function mapS3Object(array $obj, string $skipPrefix, string $bucket, string $region, array $config): ?array
    {
        $key = (string) ($obj['Key'] ?? '');
        if ($key === '' || $key === $skipPrefix || str_ends_with($key, '/')) {
            return null;
        }
        $lastMod = $obj['LastModified'] ?? null;

        return [
            'object_key' => $key,
            'name' => basename($key),
            'url' => $this->buildPublicUrl($key, $bucket, $region, $config),
            'size_bytes' => (int) ($obj['Size'] ?? 0),
            'mime_type' => 'application/octet-stream',
            'updated_at' => $lastMod instanceof \DateTimeInterface ? $lastMod->format(\DateTimeInterface::ATOM) : null,
        ];
    }

    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));

        try {
            $res = $this->buildS3Client($credentials, $config)->getObject([
                'Bucket' => $bucket,
                'Key' => $objectKey,
            ]);
            $bytes = (string) ($res['Body'] ?? '');
            if (strlen($bytes) > (int) config('integrations.max_transfer_bytes', 20 * 1024 * 1024)) {
                throw new RuntimeException('File exceeds cross-cloud transfer size limit.', 422);
            }

            return $bytes;
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to read file from AWS S3.', 502, $e);
        }
    }

    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $cleanFolder = $this->normalizePrefix($folder);
        $safeBase = Str::slug(pathinfo($filename, PATHINFO_FILENAME)) ?: 'file';
        $ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION) ?: 'png');
        $key = ltrim(($cleanFolder !== '' ? "{$cleanFolder}/" : '')."{$safeBase}.{$ext}", '/');

        try {
            $disk = $this->buildDisk($credentials, $config);
            $contentType = $mimeType ?: 'application/octet-stream';
            try {
                $disk->put($key, $contents, ['visibility' => 'public', 'ContentType' => $contentType]);
            } catch (Throwable) {
                // Retry without ACL visibility for buckets with "Bucket owner enforced" (ACLs disabled)
                $disk->put($key, $contents, ['ContentType' => $contentType]);
            }
        } catch (RuntimeException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to upload file to AWS S3.', 502, $e);
        }

        return [
            'bucket' => $bucket,
            'object_key' => $key,
            'url' => $this->buildPublicUrl($key, $bucket, $region, $config),
            'filename' => "{$safeBase}.{$ext}",
            'mime_type' => $mimeType ?: 'application/octet-stream',
            'size_bytes' => strlen($contents),
        ];
    }

    public function createFolder(string $folderPath, array $credentials, array $config): void
    {
        $clean = $this->normalizePrefix($folderPath);
        if ($clean === '') {
            throw new RuntimeException('Folder name is required.', 422);
        }

        try {
            $this->buildDisk($credentials, $config)->put("{$clean}/", '');
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to create folder on AWS S3.', 502, $e);
        }
    }

    public function deleteFolder(string $folderPath, array $credentials, array $config): void
    {
        $clean = $this->normalizePrefix($folderPath);
        if ($clean === '') {
            throw new RuntimeException('Folder path is required.', 422);
        }

        try {
            $disk = $this->buildDisk($credentials, $config);
            $all = $disk->allFiles($clean);
            if ($all !== []) {
                $disk->delete($all);
            }
            $disk->delete("{$clean}/");
        } catch (Throwable $e) {
            throw new RuntimeException('Failed to delete folder from AWS S3.', 502, $e);
        }
    }

    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array
    {
        $bucket = trim((string) ($config['bucket'] ?? ''));
        $region = trim((string) ($config['region'] ?? ''));
        $cleanName = basename(str_replace('\\', '/', trim($newName)));
        $safeBase = Str::slug(pathinfo($cleanName, PATHINFO_FILENAME)) ?: 'file';
        $ext = strtolower(pathinfo($cleanName, PATHINFO_EXTENSION) ?: pathinfo($objectKey, PATHINFO_EXTENSION) ?: 'png');
        $finalName = "{$safeBase}.{$ext}";

        $dir = str_replace('\\', '/', dirname($objectKey));
        $newKey = ($dir !== '.' && $dir !== '' ? trim($dir, '/').'/' : '').$finalName;

        if ($newKey !== $objectKey) {
            try {
                $disk = $this->buildDisk($credentials, $config);
                $disk->copy($objectKey, $newKey);
                $disk->delete($objectKey);
            } catch (Throwable $e) {
                throw new RuntimeException('Failed to rename file on AWS S3.', 502, $e);
            }
        }

        return [
            'object_key' => $newKey,
            'name' => $finalName,
            'url' => $this->buildPublicUrl($newKey, $bucket, $region, $config),
        ];
    }

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    private function buildDisk(array $credentials, array $config): Filesystem
    {
        $base = $this->extractS3Params($credentials, $config);
        $diskConfig = [
            'driver' => 's3',
            'key' => $base['key'],
            'secret' => $base['secret'],
            'region' => $base['region'],
            'bucket' => trim((string) ($config['bucket'] ?? '')),
            'throw' => true,
        ];
        if ($base['endpoint'] !== null) {
            $diskConfig['endpoint'] = $base['endpoint'];
            $diskConfig['use_path_style_endpoint'] = true;
        }

        return Storage::build($diskConfig);
    }

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    private function buildS3Client(array $credentials, array $config): S3Client
    {
        $base = $this->extractS3Params($credentials, $config);
        $clientConfig = [
            'version' => 'latest',
            'region' => $base['region'],
            'credentials' => [
                'key' => $base['key'],
                'secret' => $base['secret'],
            ],
        ];
        if ($base['endpoint'] !== null) {
            $clientConfig['endpoint'] = $base['endpoint'];
            $clientConfig['use_path_style_endpoint'] = true;
        }

        return new S3Client($clientConfig);
    }

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{key: string, secret: string, region: string, endpoint: string|null}
     */
    private function extractS3Params(array $credentials, array $config): array
    {
        $accessKey = trim((string) ($credentials['access_key_id'] ?? ''));
        $secretKey = trim((string) ($credentials['secret_access_key'] ?? ''));
        if ($accessKey === '' || $secretKey === '') {
            throw new RuntimeException('AWS S3 access key and secret key are required.', 422);
        }

        $endpoint = $this->nullableTrim($config['endpoint'] ?? null);
        if ($endpoint !== null) {
            $this->assertSafeEndpoint($endpoint);
        }

        return [
            'key' => $accessKey,
            'secret' => $secretKey,
            'region' => trim((string) ($config['region'] ?? 'us-east-1')),
            'endpoint' => $endpoint,
        ];
    }

    private function buildObjectKey(string $prefix, string $filename): string
    {
        $safeBase = Str::slug(pathinfo($filename, PATHINFO_FILENAME)) ?: 'image';
        $ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION) ?: 'png');
        $dateSegment = now()->format('Y/m');

        return ltrim("{$prefix}/{$dateSegment}/".Str::uuid()."-{$safeBase}.{$ext}", '/');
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

    private function assertSafeEndpoint(string $endpoint): void
    {
        SafeUrlValidator::assertSafeUrl($endpoint, 422);
    }
}
