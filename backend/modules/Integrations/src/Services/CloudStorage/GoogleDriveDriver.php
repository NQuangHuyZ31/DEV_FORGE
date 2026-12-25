<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Google Drive v3 cloud storage driver using OAuth2 refresh token.
 */
class GoogleDriveDriver implements CloudStorageDriverInterface
{
    private const VIRTUAL_SHARED_WITH_ME = '__shared_with_me__';
    private const VIRTUAL_COMPUTERS = '__computers__';

    public function provider(): string
    {
        return 'google_drive';
    }

    public function verify(array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials, true);
        $resp = $this->driveHttp($token)
            ->get($this->driveApiBase().'/about', ['fields' => 'user(emailAddress,displayName)']);

        if (! $resp->successful()) {
            throw new RuntimeException('Unable to access Google Drive API. Ensure Drive API is enabled for your OAuth client.', 422);
        }

        $email = (string) ($resp->json('user.emailAddress') ?? $resp->json('user.displayName') ?? 'Google Drive');

        return [
            'account_label' => $email,
            'metadata' => [
                'email' => $email,
                'root_folder_id' => $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root')),
            ],
        ];
    }

    public function presign(array $meta, array $credentials, array $config): array
    {
        $token = $this->resolveAccessToken($credentials);
        $parentId = $this->resolveParentId((string) ($meta['folder'] ?? ''), $config);
        $filename = basename(str_replace('\\', '/', (string) ($meta['filename'] ?? 'file.png')));
        $mimeType = (string) ($meta['mime_type'] ?? 'application/octet-stream');

        $resp = $this->driveHttp($token)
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
        $resp = $this->driveHttp($this->resolveAccessToken($credentials))
            ->delete($this->driveApiBase()."/files/{$fileId}");

        if (! $resp->successful() && $resp->status() !== 404) {
            throw new RuntimeException('Failed to delete file from Google Drive.', 502);
        }
    }

    public function browse(string $folder, array $credentials, array $config): array
    {
        $cleanFolder = trim($folder, '/');
        $isShared = $cleanFolder === self::VIRTUAL_SHARED_WITH_ME;
        $isComputers = $cleanFolder === self::VIRTUAL_COMPUTERS;

        $query = match (true) {
            $isShared => 'sharedWithMe = true and trashed = false',
            $isComputers => "mimeType = 'application/vnd.google-apps.folder' and 'me' in owners and trashed = false",
            default => "'{$this->resolveParentId($cleanFolder, $config)}' in parents and trashed = false",
        };

        $resp = $this->driveHttp($this->resolveAccessToken($credentials))
            ->get($this->driveApiBase().'/files', [
                'q' => $query,
                'pageSize' => 200,
                'orderBy' => 'folder,name',
                'supportsAllDrives' => 'true',
                'includeItemsFromAllDrives' => 'true',
                'fields' => 'files(id,name,mimeType,parents,size,modifiedTime,webContentLink,webViewLink,thumbnailLink)',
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
            if ($isComputers && ! empty($item['parents'])) {
                continue;
            }
            $id = (string) $item['id'];
            $name = (string) ($item['name'] ?? $id);
            $mime = (string) ($item['mimeType'] ?? 'application/octet-stream');

            if ($mime === 'application/vnd.google-apps.folder') {
                $folders[] = ['name' => $name, 'path' => $id];
                continue;
            }

            $files[] = $this->mapDriveFile($item);
        }

        if ($cleanFolder === '') {
            array_unshift(
                $folders,
                ['name' => 'Shared with me', 'path' => self::VIRTUAL_SHARED_WITH_ME],
                ['name' => 'Computers', 'path' => self::VIRTUAL_COMPUTERS],
            );
        }

        return ['folder' => $cleanFolder, 'folders' => $folders, 'files' => $files];
    }

    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string
    {
        $fileId = $this->normalizeFolderId($objectKey);
        $resp = $this->driveHttp($this->resolveAccessToken($credentials), $this->transferTimeout())
            ->get($this->driveApiBase()."/files/{$fileId}", ['alt' => 'media']);

        if (! $resp->successful()) {
            throw new RuntimeException('Failed to download file from Google Drive.', 502);
        }
        $bytes = $resp->body();
        if (strlen($bytes) > (int) config('integrations.max_transfer_bytes', 20 * 1024 * 1024)) {
            throw new RuntimeException('File exceeds cross-cloud transfer size limit.', 422);
        }

        return $bytes;
    }

    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config): array
    {
        $parentId = $this->resolveParentId($folder, $config);
        $cleanName = basename(str_replace('\\', '/', $filename ?: 'file.png'));
        $mime = $mimeType ?: 'application/octet-stream';

        $boundary = 'devforge_'.bin2hex(random_bytes(8));
        $metaJson = json_encode(['name' => $cleanName, 'parents' => [$parentId]], JSON_THROW_ON_ERROR);
        $body = "--{$boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{$metaJson}\r\n"
            ."--{$boundary}\r\nContent-Type: {$mime}\r\n\r\n{$contents}\r\n--{$boundary}--";

        $resp = $this->driveHttp($this->resolveAccessToken($credentials), $this->transferTimeout())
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
        $trimmed = trim($folderPath, '/');
        if ($trimmed === '') {
            throw new RuntimeException('Folder name is required.', 422);
        }

        $parts = explode('/', $trimmed);
        $name = array_pop($parts);
        $parentId = $this->resolveParentId(implode('/', $parts), $config);

        $resp = $this->driveHttp($this->resolveAccessToken($credentials))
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
        $clean = trim($folderPath, '/');
        if ($clean === self::VIRTUAL_SHARED_WITH_ME || $clean === self::VIRTUAL_COMPUTERS) {
            throw new RuntimeException('Cannot delete virtual Google Drive root folder.', 422);
        }
        $this->delete($folderPath, $credentials, $config);
    }

    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array
    {
        $fileId = $this->normalizeFolderId($objectKey);
        $cleanName = basename(str_replace('\\', '/', trim($newName)));
        if ($cleanName === '') {
            throw new RuntimeException('New filename is required.', 422);
        }

        $resp = $this->driveHttp($this->resolveAccessToken($credentials))
            ->patch($this->driveApiBase()."/files/{$fileId}?fields=id,name,webViewLink", ['name' => $cleanName]);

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

    public function stats(array $credentials, array $config, ?string $cursor = null): array
    {
        $token = $this->resolveAccessToken($credentials);
        $usedBytes = 0;
        $quotaBytes = null;
        $accountLabel = 'Google Drive';
        $details = [];

        if ($cursor === null || $cursor === '') {
            $aboutResp = $this->driveHttp($token)
                ->get($this->driveApiBase().'/about', ['fields' => 'user(emailAddress,displayName),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)']);

            if (! $aboutResp->successful()) {
                throw new RuntimeException('Failed to fetch Google Drive storage quota.', 502);
            }

            $quota = (array) $aboutResp->json('storageQuota', []);
            $accountLabel = (string) ($aboutResp->json('user.emailAddress') ?? $aboutResp->json('user.displayName') ?? 'Google Drive');
            $usedBytes = (int) ($quota['usage'] ?? 0);
            $quotaBytes = isset($quota['limit']) ? (int) $quota['limit'] : null;
            $details = [
                'email' => $accountLabel,
                'usage_in_drive_bytes' => (int) ($quota['usageInDrive'] ?? 0),
                'trash_bytes' => (int) ($quota['usageInDriveTrash'] ?? 0),
            ];
        }

        $query = [
            'q' => "trashed = false and mimeType != 'application/vnd.google-apps.folder'",
            'pageSize' => 500,
            'orderBy' => 'modifiedTime desc',
            'fields' => 'nextPageToken,files(id,name,mimeType,size,modifiedTime,webContentLink,webViewLink,thumbnailLink)',
        ];
        if ($cursor !== null && $cursor !== '') {
            $query['pageToken'] = $cursor;
        }

        $filesResp = $this->driveHttp($token)->get($this->driveApiBase().'/files', $query);
        if (! $filesResp->successful()) {
            throw new RuntimeException('Failed to list Google Drive files.', 502);
        }

        $files = [];
        foreach ((array) $filesResp->json('files', []) as $item) {
            if (! is_array($item) || empty($item['id'])) {
                continue;
            }
            $files[] = $this->mapDriveFile($item);
        }

        $nextCursor = $filesResp->json('nextPageToken');
        $nextCursor = is_string($nextCursor) && $nextCursor !== '' ? $nextCursor : null;

        return [
            'provider' => $this->provider(),
            'account_label' => $accountLabel,
            'used_bytes' => $usedBytes,
            'quota_bytes' => $quotaBytes,
            'file_count' => count($files),
            'truncated' => $nextCursor !== null,
            'next_cursor' => $nextCursor,
            'details' => $details,
            'files' => $files,
        ];
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array{object_key: string, name: string, url: string, size_bytes: int, mime_type: string, updated_at: string|null}
     */
    private function mapDriveFile(array $item): array
    {
        $id = (string) $item['id'];

        return [
            'object_key' => $id,
            'name' => (string) ($item['name'] ?? $id),
            'url' => (string) ($item['thumbnailLink'] ?? $item['webViewLink'] ?? "https://drive.google.com/uc?id={$id}"),
            'size_bytes' => (int) ($item['size'] ?? 0),
            'mime_type' => (string) ($item['mimeType'] ?? 'application/octet-stream'),
            'updated_at' => isset($item['modifiedTime']) ? (string) $item['modifiedTime'] : null,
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
            ->timeout((int) config('integrations.http_timeout', 15))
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

    private function driveHttp(string $token, ?int $timeout = null): PendingRequest
    {
        return Http::withToken($token)
            ->withoutRedirecting()
            ->timeout($timeout ?? (int) config('integrations.http_timeout', 20));
    }

    private function transferTimeout(): int
    {
        return (int) config('integrations.transfer_timeout', 35);
    }

    /** @param array<string, mixed> $config */
    private function resolveParentId(string $folder, array $config): string
    {
        $clean = trim($folder, '/');

        return $clean !== ''
            ? $this->normalizeFolderId($clean)
            : $this->normalizeFolderId((string) ($config['root_folder_id'] ?? 'root'));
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
}
