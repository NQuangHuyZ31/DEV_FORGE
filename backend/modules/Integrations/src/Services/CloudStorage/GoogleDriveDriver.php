<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Google Drive v3 cloud storage driver using OAuth2 refresh token.
 */
class GoogleDriveDriver implements CloudStorageDriverInterface
{
    public function provider(): string
    {
        return 'google_drive';
    }

    public function verify(array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials, true);
        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20))
            ->get($this->driveApiBase().'/about', ['fields' => 'user(emailAddress,displayName)']);

        if (! $resp->successful()) {
            throw new RuntimeException('Unable to access Google Drive API. Ensure Drive API is enabled for your OAuth client.', 422);
        }

        $email = (string) ($resp->json('user.emailAddress') ?? $resp->json('user.displayName') ?? 'Google Drive');
        $rootFolder = $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));

        return [
            'account_label' => $email,
            'metadata' => [
                'email' => $email,
                'root_folder_id' => $rootFolder,
            ],
        ];
    }

    public function presign(array $meta, array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials);
        $folder = trim((string) ($meta['folder'] ?? ''));
        $parentId = $folder !== '' ? $this->normalizeFolderId($folder) : $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));
        $filename = basename(str_replace('\\', '/', (string) ($meta['filename'] ?? 'file.png')));
        $mimeType = (string) ($meta['mime_type'] ?? 'application/octet-stream');

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(20)
            ->withHeaders([
                'X-Upload-Content-Type' => $mimeType,
                'X-Upload-Content-Length' => (string) (int) ($meta['size_bytes'] ?? 0),
            ])
            ->post($this->uploadApiBase().'/files?uploadType=resumable', [
                'name' => $filename,
                'parents' => [$parentId],
            ]);

        $uploadUrl = $resp->header('Location');
        if (! $resp->successful() || $uploadUrl === '') {
            throw new RuntimeException('Failed to initiate Google Drive upload session.', 502);
        }

        return [
            'method' => 'PUT',
            'upload_url' => $uploadUrl,
            'headers' => ['Content-Type' => $mimeType],
            'fields' => [],
            'bucket' => $parentId,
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
            '',
            $credentials,
            $config,
        );
    }

    public function delete(string $objectKey, array $credentials, array $config): void
    {
        $fileId = $this->normalizeFolderId($objectKey);
        $token = $this->resolveAccessToken($credentials);
        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(20)
            ->delete($this->driveApiBase()."/files/{$fileId}");

        if (! $resp->successful() && $resp->status() !== 404) {
            throw new RuntimeException('Failed to delete file from Google Drive.', 502);
        }
    }

    public function browse(string $folder, array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials);
        $cleanFolder = trim($folder, '/');
        $parentId = $cleanFolder !== '' ? $this->normalizeFolderId($cleanFolder) : $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout((int) config('integrations.http_timeout', 20))
            ->get($this->driveApiBase().'/files', [
                'q' => "'{$parentId}' in parents and trashed = false",
                'pageSize' => 200,
                'orderBy' => 'folder,name',
                'fields' => 'files(id,name,mimeType,size,modifiedTime,webContentLink,webViewLink,thumbnailLink)',
            ]);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to list Google Drive folder contents.', 502);
        }

        $folders = [];
        $files = [];
        foreach ((array) $resp->json('files', []) as $item) {
            if (! is_array($item) || empty($item['id'])) {
                continue;
            }
            $id = (string) $item['id'];
            $name = (string) ($item['name'] ?? $id);
            $mime = (string) ($item['mimeType'] ?? 'application/octet-stream');

            if ($mime === 'application/vnd.google-apps.folder') {
                $folders[] = ['name' => $name, 'path' => $id];
                continue;
            }

            $files[] = [
                'object_key' => $id,
                'name' => $name,
                'url' => (string) ($item['thumbnailLink'] ?? $item['webViewLink'] ?? "https://drive.google.com/uc?id={$id}"),
                'size_bytes' => (int) ($item['size'] ?? 0),
                'mime_type' => $mime,
                'updated_at' => isset($item['modifiedTime']) ? (string) $item['modifiedTime'] : null,
            ];
        }

        return ['folder' => $cleanFolder, 'folders' => $folders, 'files' => $files];
    }

    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string
    {
        $fileId = $this->normalizeFolderId($objectKey);
        $token = $this->resolveAccessToken($credentials);

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(35)
            ->get($this->driveApiBase()."/files/{$fileId}", ['alt' => 'media']);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to download file from Google Drive.', 502);
        }
        $bytes = $resp->body();
        if (strlen($bytes) > 20 * 1024 * 1024) {
            throw new RuntimeException('File exceeds 20 MB cross-cloud transfer limit.', 422);
        }

        return $bytes;
    }

    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials);
        $cleanFolder = trim($folder, '/');
        $parentId = $cleanFolder !== '' ? $this->normalizeFolderId($cleanFolder) : $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));
        $cleanName = basename(str_replace('\\', '/', $filename ?: 'file.png'));
        $mime = $mimeType ?: 'application/octet-stream';

        $boundary = 'devforge_'.bin2hex(random_bytes(8));
        $metaJson = json_encode(['name' => $cleanName, 'parents' => [$parentId]], JSON_THROW_ON_ERROR);
        $body = "--{$boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{$metaJson}\r\n"
            ."--{$boundary}\r\nContent-Type: {$mime}\r\n\r\n{$contents}\r\n--{$boundary}--";

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(35)
            ->withBody($body, "multipart/related; boundary={$boundary}")
            ->post($this->uploadApiBase().'/files?uploadType=multipart&fields=id,name,size,mimeType,webViewLink');

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to upload file to Google Drive.', 502);
        }
        $data = $resp->json();
        $id = (string) ($data['id'] ?? '');

        return [
            'bucket' => $parentId,
            'object_key' => $id,
            'url' => (string) ($data['webViewLink'] ?? "https://drive.google.com/uc?id={$id}"),
            'filename' => (string) ($data['name'] ?? $cleanName),
            'mime_type' => (string) ($data['mimeType'] ?? $mime),
            'size_bytes' => (int) ($data['size'] ?? strlen($contents)),
        ];
    }

    public function createFolder(string $folderPath, array $credentials, array $config): void
    {
        $token = $this->resolveAccessToken($credentials);
        $trimmed = trim($folderPath, '/');
        if ($trimmed === '') {
            throw new RuntimeException('Folder name is required.', 422);
        }

        $parts = explode('/', $trimmed);
        $name = array_pop($parts);
        $parentRaw = implode('/', $parts);
        $parentId = $parentRaw !== '' ? $this->normalizeFolderId($parentRaw) : $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(20)
            ->post($this->driveApiBase().'/files', [
                'name' => $name,
                'mimeType' => 'application/vnd.google-apps.folder',
                'parents' => [$parentId],
            ]);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to create folder on Google Drive.', 502);
        }
    }

    public function deleteFolder(string $folderPath, array $credentials, array $config): void
    {
        $this->delete($folderPath, $credentials, $config);
    }

    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array
    {
        $fileId = $this->normalizeFolderId($objectKey);
        $token = $this->resolveAccessToken($credentials);
        $cleanName = basename(str_replace('\\', '/', trim($newName)));
        if ($cleanName === '') {
            throw new RuntimeException('New filename is required.', 422);
        }

        $resp = Http::withToken($token)
            ->withoutRedirecting()
            ->timeout(20)
            ->patch($this->driveApiBase()."/files/{$fileId}?fields=id,name,webViewLink", [
                'name' => $cleanName,
            ]);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to rename file on Google Drive.', 502);
        }
        $data = $resp->json();

        return [
            'object_key' => (string) ($data['id'] ?? $fileId),
            'name' => (string) ($data['name'] ?? $cleanName),
            'url' => (string) ($data['webViewLink'] ?? "https://drive.google.com/uc?id={$fileId}"),
        ];
    }

    /** @param array<string, mixed> $credentials */
    private function resolveAccessToken(array $credentials, bool $fresh = false): string
    {
        $clientId = trim((string) ($credentials['client_id'] ?? ''));
        $clientSecret = trim((string) ($credentials['client_secret'] ?? ''));
        $refreshToken = trim((string) ($credentials['refresh_token'] ?? ''));

        if ($clientId === '' || $clientSecret === '' || $refreshToken === '') {
            throw new RuntimeException('Google Drive Client ID, Client Secret, and Refresh Token are required.', 422);
        }

        $cacheKey = 'gdrive_token_'.hash('sha256', "{$clientId}|{$refreshToken}");
        if (! $fresh) {
            $cached = Cache::get($cacheKey);
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        $resp = Http::asForm()
            ->withoutRedirecting()
            ->timeout(15)
            ->post($this->oauthTokenUrl(), [
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token',
            ]);

        $accessToken = (string) ($resp->json('access_token') ?? '');
        if (! $resp->successful() || $accessToken === '') {
            $err = (string) ($resp->json('error_description') ?? $resp->json('error') ?? 'Invalid Google Drive OAuth credentials.');
            throw new RuntimeException("Google Drive auth error: {$err}", 422);
        }

        Cache::put($cacheKey, $accessToken, now()->addMinutes((int) config('integrations.google_drive.token_cache_minutes', 45)));

        return $accessToken;
    }

    private function driveApiBase(): string
    {
        return rtrim((string) config('integrations.google_drive.api_base_url', 'https://www.googleapis.com/drive/v3'), '/');
    }

    private function uploadApiBase(): string
    {
        return rtrim((string) config('integrations.google_drive.upload_base_url', 'https://www.googleapis.com/upload/drive/v3'), '/');
    }

    private function oauthTokenUrl(): string
    {
        return (string) config('integrations.google_drive.oauth_token_url', 'https://oauth2.googleapis.com/token');
    }

    private function normalizeFolderId(string $id): string
    {
        $clean = trim($id, '/');
        if ($clean === '') {
            return 'root';
        }
        if (preg_match('/^[A-Za-z0-9._-]+$/', $clean) !== 1 || str_contains($clean, '..')) {
            throw new RuntimeException('Invalid Google Drive folder or file ID.', 422);
        }

        return $clean;
    }
}
