<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Modules\Core\Support\SafeUrlValidator;
use RuntimeException;

/**
 * Cloudinary image upload & management driver via Cloudinary REST API.
 */
class CloudinaryDriver implements CloudStorageDriverInterface
{
    public function provider(): string
    {
        return 'cloudinary';
    }

    public function verify(array $credentials, array $config): array
    {
        $auth = $this->extractAuth($credentials, $config, true);
        $response = $this->cloudinaryHttp($auth['api_key'], $auth['api_secret'])
            ->get($this->baseUrl()."/{$auth['cloud_name']}/resources/image", ['max_results' => 1]);

        if (! $response->successful()) {
            throw new RuntimeException('Invalid Cloudinary credentials or cloud name.', 422);
        }

        return [
            'account_label' => $auth['cloud_name'],
            'metadata' => [
                'cloud_name' => $auth['cloud_name'],
                'folder' => trim((string) ($config['folder'] ?? 'devforge'), '/') ?: 'devforge',
            ],
        ];
    }

    public function presign(array $meta, array $credentials, array $config): array
    {
        $auth = $this->extractAuth($credentials, $config);
        $hasExplicitFolder = array_key_exists('folder', $meta);
        $folder = $hasExplicitFolder
            ? trim((string) $meta['folder'], '/')
            : trim((string) ($config['folder'] ?? 'devforge'), '/');
        $timestamp = time();

        $paramsToSign = [];
        if ($folder !== '') {
            $paramsToSign['folder'] = $folder;
        }
        if ($hasExplicitFolder) {
            $paramsToSign['public_id'] = Str::slug(pathinfo($meta['filename'], PATHINFO_FILENAME)) ?: 'file';
        }
        $paramsToSign['timestamp'] = $timestamp;

        $fields = [
            'api_key' => $auth['api_key'],
            'timestamp' => (string) $timestamp,
            'signature' => $this->signParams($paramsToSign, $auth['api_secret']),
        ];
        if ($folder !== '') {
            $fields['folder'] = $folder;
        }
        if (isset($paramsToSign['public_id'])) {
            $fields['public_id'] = $paramsToSign['public_id'];
        }

        return [
            'method' => 'POST',
            'upload_url' => $this->baseUrl()."/{$auth['cloud_name']}/image/upload",
            'headers' => [],
            'fields' => $fields,
            'bucket' => $auth['cloud_name'],
            'object_key' => '',
            'final_url' => '',
            'expires_in' => 300,
        ];
    }

    public function upload(UploadedFile $file, array $credentials, array $config): array
    {
        $bytes = file_get_contents($file->getRealPath());
        if ($bytes === false) {
            throw new RuntimeException('Unable to read uploaded file.', 422);
        }

        return $this->uploadToFolder(
            $bytes,
            $file->getClientOriginalName() ?: 'image.png',
            $file->getMimeType() ?: 'application/octet-stream',
            trim((string) ($config['folder'] ?? 'devforge'), '/'),
            $credentials,
            $config,
            false,
        );
    }

    public function delete(string $objectKey, array $credentials, array $config): void
    {
        $auth = $this->extractAuth($credentials, $config);
        $timestamp = time();
        $signature = $this->signParams(['public_id' => $objectKey, 'timestamp' => $timestamp], $auth['api_secret']);

        $response = Http::asForm()
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 15))
            ->post($this->baseUrl()."/{$auth['cloud_name']}/image/destroy", [
                'public_id' => $objectKey,
                'api_key' => $auth['api_key'],
                'timestamp' => (string) $timestamp,
                'signature' => $signature,
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Failed to delete image from Cloudinary.', 502);
        }
    }

    public function browse(string $folder, array $credentials, array $config): array
    {
        $auth = $this->extractAuth($credentials, $config);
        $cleanFolder = trim($folder, '/');
        $http = $this->cloudinaryHttp($auth['api_key'], $auth['api_secret']);

        $folderEndpoint = $cleanFolder === ''
            ? $this->baseUrl()."/{$auth['cloud_name']}/folders"
            : $this->baseUrl()."/{$auth['cloud_name']}/folders/{$cleanFolder}";

        $foldersResp = $http->get($folderEndpoint);
        $folders = [];
        if ($foldersResp->successful()) {
            foreach ((array) $foldersResp->json('folders', []) as $item) {
                if (! is_array($item) || empty($item['path'])) {
                    continue;
                }
                $folders[] = [
                    'name' => (string) ($item['name'] ?? basename((string) $item['path'])),
                    'path' => trim((string) $item['path'], '/'),
                ];
            }
        }

        $query = ['max_results' => 100];
        if ($cleanFolder !== '') {
            $query['prefix'] = "{$cleanFolder}/";
        }
        $filesResp = $http->get($this->baseUrl()."/{$auth['cloud_name']}/resources/image/upload", $query);

        if (! $filesResp->successful()) {
            throw new RuntimeException('Failed to list Cloudinary folder contents.', 502);
        }

        $files = [];
        foreach ((array) $filesResp->json('resources', []) as $res) {
            if (! is_array($res) || empty($res['public_id'])) {
                continue;
            }
            $publicId = (string) $res['public_id'];
            $relative = $cleanFolder === '' ? $publicId : ltrim(Str::after($publicId, "{$cleanFolder}/"), '/');
            if (str_contains($relative, '/')) {
                continue;
            }
            $files[] = $this->mapCloudinaryFile($res, $relative);
        }

        return ['folder' => $cleanFolder, 'folders' => $folders, 'files' => $files];
    }

    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string
    {
        SafeUrlValidator::assertSafeUrl($url, 422);
        $resp = Http::withoutRedirecting()->timeout((int) config('integrations.transfer_timeout', 35))->get($url);
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to download file from Cloudinary.', 502);
        }
        $bytes = $resp->body();
        if (strlen($bytes) > (int) config('integrations.max_transfer_bytes', 20 * 1024 * 1024)) {
            throw new RuntimeException('File exceeds cross-cloud transfer size limit.', 422);
        }

        return $bytes;
    }

    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config, bool $explicitPublicId = true): array
    {
        $auth = $this->extractAuth($credentials, $config);
        $cleanFolder = trim($folder, '/');
        $timestamp = time();
        $publicId = Str::slug(pathinfo($filename, PATHINFO_FILENAME)) ?: 'file';

        $paramsToSign = ['timestamp' => $timestamp];
        if ($cleanFolder !== '') {
            $paramsToSign['folder'] = $cleanFolder;
        }
        if ($explicitPublicId) {
            $paramsToSign['public_id'] = $publicId;
        }
        $signature = $this->signParams($paramsToSign, $auth['api_secret']);

        $payload = [
            'api_key' => $auth['api_key'],
            'timestamp' => (string) $timestamp,
            'signature' => $signature,
        ];
        if ($cleanFolder !== '') {
            $payload['folder'] = $cleanFolder;
        }
        if ($explicitPublicId) {
            $payload['public_id'] = $publicId;
        }

        $resp = Http::withoutRedirecting()
            ->timeout((int) config('integrations.transfer_timeout', 35))
            ->attach('file', $contents, $filename ?: 'image.png')
            ->post($this->baseUrl()."/{$auth['cloud_name']}/image/upload", $payload);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to upload file to Cloudinary.', 502);
        }
        $data = $resp->json();

        return [
            'bucket' => $auth['cloud_name'],
            'object_key' => (string) ($data['public_id'] ?? ''),
            'url' => (string) ($data['secure_url'] ?? $data['url'] ?? ''),
            'filename' => $filename ?: 'image.png',
            'mime_type' => $mimeType ?: 'application/octet-stream',
            'size_bytes' => (int) ($data['bytes'] ?? strlen($contents)),
        ];
    }

    public function createFolder(string $folderPath, array $credentials, array $config): void
    {
        $auth = $this->extractAuth($credentials, $config);
        $clean = trim($folderPath, '/');
        if ($clean === '') {
            throw new RuntimeException('Folder name is required.', 422);
        }

        $resp = $this->cloudinaryHttp($auth['api_key'], $auth['api_secret'])
            ->post($this->baseUrl()."/{$auth['cloud_name']}/folders/{$clean}");

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to create folder on Cloudinary.', 502);
        }
    }

    public function stats(array $credentials, array $config, ?string $cursor = null): array
    {
        $auth = $this->extractAuth($credentials, $config);
        $http = $this->cloudinaryHttp($auth['api_key'], $auth['api_secret']);

        $usedBytes = 0;
        $quotaBytes = null;
        $fileCount = null;
        $details = ['cloud_name' => $auth['cloud_name']];

        if ($cursor === null || $cursor === '') {
            $usageResp = $http->get($this->baseUrl()."/{$auth['cloud_name']}/usage");
            if ($usageResp->successful()) {
                $usage = $usageResp->json();
                $usedBytes = (int) ($usage['storage']['usage'] ?? 0);
                $quotaBytes = isset($usage['storage']['limit']) ? (int) $usage['storage']['limit'] : null;
                $fileCount = isset($usage['resources']) ? (int) $usage['resources'] : null;
                $details = [
                    'cloud_name' => $auth['cloud_name'],
                    'plan' => (string) ($usage['plan'] ?? ''),
                    'bandwidth_bytes' => (int) ($usage['bandwidth']['usage'] ?? 0),
                    'credits_used' => (float) ($usage['credits']['usage'] ?? 0),
                ];
            }
        }

        $query = ['max_results' => 500];
        if ($cursor !== null && $cursor !== '') {
            $query['next_cursor'] = $cursor;
        }

        $filesResp = $http->get($this->baseUrl()."/{$auth['cloud_name']}/resources/image/upload", $query);
        if (! $filesResp->successful()) {
            throw new RuntimeException('Failed to list Cloudinary resources.', 502);
        }

        $files = [];
        foreach ((array) $filesResp->json('resources', []) as $res) {
            if (! is_array($res) || empty($res['public_id'])) {
                continue;
            }
            $files[] = $this->mapCloudinaryFile($res, (string) $res['public_id']);
        }

        $nextCursor = $filesResp->json('next_cursor');
        $nextCursor = is_string($nextCursor) && $nextCursor !== '' ? $nextCursor : null;

        return [
            'provider' => $this->provider(),
            'account_label' => $auth['cloud_name'],
            'used_bytes' => $usedBytes,
            'quota_bytes' => $quotaBytes,
            'file_count' => $fileCount ?? count($files),
            'truncated' => $nextCursor !== null,
            'next_cursor' => $nextCursor,
            'details' => $details,
            'files' => $files,
        ];
    }

    /**
     * @param  array<string, mixed>  $res
     * @return array{object_key: string, name: string, url: string, size_bytes: int, mime_type: string, updated_at: string|null}
     */
    private function mapCloudinaryFile(array $res, string $relative): array
    {
        $publicId = (string) $res['public_id'];
        $format = (string) ($res['format'] ?? 'png');

        return [
            'object_key' => $publicId,
            'name' => basename($relative).($format !== '' ? ".{$format}" : ''),
            'url' => (string) ($res['secure_url'] ?? $res['url'] ?? ''),
            'size_bytes' => (int) ($res['bytes'] ?? 0),
            'mime_type' => $format !== '' ? "image/{$format}" : 'application/octet-stream',
            'updated_at' => isset($res['created_at']) ? (string) $res['created_at'] : null,
        ];
    }

    public function deleteFolder(string $folderPath, array $credentials, array $config): void
    {
        $auth = $this->extractAuth($credentials, $config);
        $clean = trim($folderPath, '/');
        if ($clean === '') {
            throw new RuntimeException('Folder path is required.', 422);
        }

        $http = $this->cloudinaryHttp($auth['api_key'], $auth['api_secret']);
        $http->delete($this->baseUrl()."/{$auth['cloud_name']}/resources/image/upload", ['prefix' => "{$clean}/"]);
        $resp = $http->delete($this->baseUrl()."/{$auth['cloud_name']}/folders/{$clean}");

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to delete folder from Cloudinary.', 502);
        }
    }

    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array
    {
        $auth = $this->extractAuth($credentials, $config);
        $cleanName = basename(str_replace('\\', '/', trim($newName)));
        $stem = Str::slug(pathinfo($cleanName, PATHINFO_FILENAME)) ?: 'file';
        $dir = str_replace('\\', '/', dirname($objectKey));
        $toPublicId = ($dir !== '.' && $dir !== '' ? trim($dir, '/').'/' : '').$stem;

        if ($toPublicId === $objectKey) {
            return ['object_key' => $objectKey, 'name' => $cleanName, 'url' => ''];
        }

        $timestamp = time();
        $signature = $this->signParams([
            'from_public_id' => $objectKey,
            'timestamp' => $timestamp,
            'to_public_id' => $toPublicId,
        ], $auth['api_secret']);

        $resp = Http::asForm()
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20))
            ->post($this->baseUrl()."/{$auth['cloud_name']}/image/rename", [
                'from_public_id' => $objectKey,
                'to_public_id' => $toPublicId,
                'api_key' => $auth['api_key'],
                'timestamp' => (string) $timestamp,
                'signature' => $signature,
            ]);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to rename file on Cloudinary.', 502);
        }
        $data = $resp->json();
        $format = (string) ($data['format'] ?? pathinfo($cleanName, PATHINFO_EXTENSION) ?: 'png');

        return [
            'object_key' => (string) ($data['public_id'] ?? $toPublicId),
            'name' => basename($toPublicId).($format !== '' ? ".{$format}" : ''),
            'url' => (string) ($data['secure_url'] ?? $data['url'] ?? ''),
        ];
    }

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{cloud_name: string, api_key: string, api_secret: string}
     */
    private function extractAuth(array $credentials, array $config, bool $strict = false): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));

        if ($strict && ($cloudName === '' || $apiKey === '' || $apiSecret === '')) {
            throw new RuntimeException('Cloudinary cloud name, API key, and API secret are required.', 422);
        }

        return ['cloud_name' => $cloudName, 'api_key' => $apiKey, 'api_secret' => $apiSecret];
    }

    private function cloudinaryHttp(string $apiKey, string $apiSecret): PendingRequest
    {
        return Http::withBasicAuth($apiKey, $apiSecret)
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20));
    }

    /** @param array<string, string|int> $params */
    private function signParams(array $params, string $apiSecret): string
    {
        ksort($params);
        $pairs = [];
        foreach ($params as $key => $value) {
            $pairs[] = "{$key}={$value}";
        }

        return sha1(implode('&', $pairs).$apiSecret);
    }

    private function baseUrl(): string
    {
        return rtrim((string) config('integrations.cloudinary.base_url', 'https://api.cloudinary.com/v1_1'), '/');
    }
}
