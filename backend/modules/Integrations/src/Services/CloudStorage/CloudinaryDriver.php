<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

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
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));

        if ($cloudName === '' || $apiKey === '' || $apiSecret === '') {
            throw new RuntimeException('Cloudinary cloud name, API key, and API secret are required.', 422);
        }

        $response = Http::withBasicAuth($apiKey, $apiSecret)
            ->timeout((int) config('integrations.http_timeout', 15))
            ->get($this->baseUrl()."/{$cloudName}/resources/image", [
                'max_results' => 1,
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Invalid Cloudinary credentials or cloud name.', 422);
        }

        return [
            'account_label' => $cloudName,
            'metadata' => [
                'cloud_name' => $cloudName,
                'folder' => trim((string) ($config['folder'] ?? 'devforge'), '/') ?: 'devforge',
            ],
        ];
    }

    public function presign(array $meta, array $credentials, array $config): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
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
            'api_key' => $apiKey,
            'timestamp' => (string) $timestamp,
            'signature' => $this->signParams($paramsToSign, $apiSecret),
        ];
        if ($folder !== '') {
            $fields['folder'] = $folder;
        }
        if (isset($paramsToSign['public_id'])) {
            $fields['public_id'] = $paramsToSign['public_id'];
        }

        return [
            'method' => 'POST',
            'upload_url' => $this->baseUrl()."/{$cloudName}/image/upload",
            'headers' => [],
            'fields' => $fields,
            'bucket' => $cloudName,
            'object_key' => '',
            'final_url' => '',
            'expires_in' => 300,
        ];
    }

    public function upload(UploadedFile $file, array $credentials, array $config): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $folder = trim((string) ($config['folder'] ?? 'devforge'), '/');
        $timestamp = time();

        $paramsToSign = [];
        if ($folder !== '') {
            $paramsToSign['folder'] = $folder;
        }
        $paramsToSign['timestamp'] = $timestamp;

        $signature = $this->signParams($paramsToSign, $apiSecret);

        $stream = fopen($file->getRealPath(), 'rb');
        if ($stream === false) {
            throw new RuntimeException('Unable to read uploaded file.', 422);
        }

        try {
            $payload = [
                'api_key' => $apiKey,
                'timestamp' => (string) $timestamp,
                'signature' => $signature,
            ];
            if ($folder !== '') {
                $payload['folder'] = $folder;
            }

            $response = Http::timeout(30)
                ->attach('file', $stream, $file->getClientOriginalName() ?: 'image.png')
                ->post($this->baseUrl()."/{$cloudName}/image/upload", $payload);
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }

        if (! $response->successful()) {
            throw new RuntimeException('Failed to upload image to Cloudinary.', 502);
        }

        $data = $response->json();

        return [
            'bucket' => $cloudName,
            'object_key' => (string) ($data['public_id'] ?? ''),
            'url' => (string) ($data['secure_url'] ?? $data['url'] ?? ''),
            'filename' => $file->getClientOriginalName() ?: 'image.png',
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size_bytes' => (int) ($data['bytes'] ?? $file->getSize() ?? 0),
        ];
    }

    public function delete(string $objectKey, array $credentials, array $config): void
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $timestamp = time();

        $signature = $this->signParams([
            'public_id' => $objectKey,
            'timestamp' => $timestamp,
        ], $apiSecret);

        $response = Http::asForm()
            ->timeout((int) config('integrations.http_timeout', 15))
            ->post($this->baseUrl()."/{$cloudName}/image/destroy", [
                'public_id' => $objectKey,
                'api_key' => $apiKey,
                'timestamp' => (string) $timestamp,
                'signature' => $signature,
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Failed to delete image from Cloudinary.', 502);
        }
    }

    public function browse(string $folder, array $credentials, array $config): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $cleanFolder = trim($folder, '/');
        $timeout = (int) config('integrations.http_timeout', 20);

        $folderEndpoint = $cleanFolder === ''
            ? $this->baseUrl()."/{$cloudName}/folders"
            : $this->baseUrl()."/{$cloudName}/folders/{$cleanFolder}";

        $foldersResp = Http::withBasicAuth($apiKey, $apiSecret)->withoutRedirecting()->timeout($timeout)->get($folderEndpoint);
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
        $filesResp = Http::withBasicAuth($apiKey, $apiSecret)
            ->withoutRedirecting()
            ->timeout($timeout)
            ->get($this->baseUrl()."/{$cloudName}/resources/image/upload", $query);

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
            $format = (string) ($res['format'] ?? 'png');
            $files[] = [
                'object_key' => $publicId,
                'name' => basename($relative).($format !== '' ? ".{$format}" : ''),
                'url' => (string) ($res['secure_url'] ?? $res['url'] ?? ''),
                'size_bytes' => (int) ($res['bytes'] ?? 0),
                'mime_type' => $format !== '' ? "image/{$format}" : 'application/octet-stream',
                'updated_at' => isset($res['created_at']) ? (string) $res['created_at'] : null,
            ];
        }

        return [
            'folder' => $cleanFolder,
            'folders' => $folders,
            'files' => $files,
        ];
    }

    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string
    {
        SafeUrlValidator::assertSafeUrl($url, 422);
        $resp = Http::withoutRedirecting()->timeout(30)->get($url);
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to download file from Cloudinary.', 502);
        }
        $bytes = $resp->body();
        if (strlen($bytes) > 20 * 1024 * 1024) {
            throw new RuntimeException('File exceeds 20 MB cross-cloud transfer limit.', 422);
        }

        return $bytes;
    }

    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $cleanFolder = trim($folder, '/');
        $timestamp = time();
        $publicId = Str::slug(pathinfo($filename, PATHINFO_FILENAME)) ?: 'file';

        $paramsToSign = ['public_id' => $publicId, 'timestamp' => $timestamp];
        if ($cleanFolder !== '') {
            $paramsToSign['folder'] = $cleanFolder;
        }
        $signature = $this->signParams($paramsToSign, $apiSecret);

        $payload = [
            'api_key' => $apiKey,
            'timestamp' => (string) $timestamp,
            'public_id' => $publicId,
            'signature' => $signature,
        ];
        if ($cleanFolder !== '') {
            $payload['folder'] = $cleanFolder;
        }

        $resp = Http::withoutRedirecting()
            ->timeout(30)
            ->attach('file', $contents, $filename ?: 'image.png')
            ->post($this->baseUrl()."/{$cloudName}/image/upload", $payload);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to upload file to Cloudinary.', 502);
        }
        $data = $resp->json();

        return [
            'bucket' => $cloudName,
            'object_key' => (string) ($data['public_id'] ?? ''),
            'url' => (string) ($data['secure_url'] ?? $data['url'] ?? ''),
            'filename' => $filename ?: 'image.png',
            'mime_type' => $mimeType ?: 'application/octet-stream',
            'size_bytes' => (int) ($data['bytes'] ?? strlen($contents)),
        ];
    }

    public function createFolder(string $folderPath, array $credentials, array $config): void
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $clean = trim($folderPath, '/');
        if ($clean === '') {
            throw new RuntimeException('Folder name is required.', 422);
        }

        $resp = Http::withBasicAuth($apiKey, $apiSecret)
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20))
            ->post($this->baseUrl()."/{$cloudName}/folders/{$clean}");

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to create folder on Cloudinary.', 502);
        }
    }

    public function deleteFolder(string $folderPath, array $credentials, array $config): void
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
        $clean = trim($folderPath, '/');
        if ($clean === '') {
            throw new RuntimeException('Folder path is required.', 422);
        }

        $timeout = (int) config('integrations.http_timeout', 20);
        Http::withBasicAuth($apiKey, $apiSecret)
            ->withoutRedirecting()
            ->timeout($timeout)
            ->delete($this->baseUrl()."/{$cloudName}/resources/image/upload", ['prefix' => "{$clean}/"]);

        $resp = Http::withBasicAuth($apiKey, $apiSecret)
            ->withoutRedirecting()
            ->timeout($timeout)
            ->delete($this->baseUrl()."/{$cloudName}/folders/{$clean}");

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to delete folder from Cloudinary.', 502);
        }
    }

    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array
    {
        $cloudName = trim((string) ($config['cloud_name'] ?? ''));
        $apiKey = trim((string) ($credentials['api_key'] ?? ''));
        $apiSecret = trim((string) ($credentials['api_secret'] ?? ''));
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
        ], $apiSecret);

        $resp = Http::asForm()
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20))
            ->post($this->baseUrl()."/{$cloudName}/image/rename", [
                'from_public_id' => $objectKey,
                'to_public_id' => $toPublicId,
                'api_key' => $apiKey,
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
