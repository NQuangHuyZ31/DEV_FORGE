<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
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
        $folder = trim((string) ($config['folder'] ?? 'devforge'), '/');
        $timestamp = time();

        $paramsToSign = [];
        if ($folder !== '') {
            $paramsToSign['folder'] = $folder;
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
