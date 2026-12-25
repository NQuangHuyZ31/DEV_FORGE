<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\CloudStorage;

use Illuminate\Http\UploadedFile;

/**
 * Contract for pluggable cloud image storage providers (AWS S3, Cloudinary, etc.).
 */
interface CloudStorageDriverInterface
{
    public function provider(): string;

    /**
     * Validate credentials and bucket/account access before saving connection.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{account_label: string, metadata: array<string, mixed>}
     */
    public function verify(array $credentials, array $config): array;

    /**
     * Generate a short-lived presigned URL or signed form fields for direct browser upload.
     *
     * @param  array{filename: string, mime_type: string, size_bytes: int}  $meta
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{
     *     method: string,
     *     upload_url: string,
     *     headers: array<string, string>,
     *     fields: array<string, string>,
     *     bucket: string,
     *     object_key: string,
     *     final_url: string,
     *     expires_in: int
     * }
     */
    public function presign(array $meta, array $credentials, array $config): array;

    /**
     * Upload an image file and return its stored object metadata and public URL.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{
     *     bucket: string,
     *     object_key: string,
     *     url: string,
     *     filename: string,
     *     mime_type: string,
     *     size_bytes: int
     * }
     */
    public function upload(UploadedFile $file, array $credentials, array $config): array;

    /**
     * Delete an uploaded object from the remote cloud storage.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function delete(string $objectKey, array $credentials, array $config): void;

    /**
     * List folders and files inside a folder/prefix.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{
     *     folder: string,
     *     folders: list<array{name: string, path: string}>,
     *     files: list<array{object_key: string, name: string, url: string, size_bytes: int, mime_type: string, updated_at: string|null}>
     * }
     */
    public function browse(string $folder, array $credentials, array $config): array;

    /**
     * Download raw object bytes safely for cross-cloud transfer.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function downloadContent(string $objectKey, string $url, array $credentials, array $config): string;

    /**
     * Upload raw file bytes into a specific destination folder.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{bucket: string, object_key: string, url: string, filename: string, mime_type: string, size_bytes: int}
     */
    public function uploadToFolder(string $contents, string $filename, string $mimeType, string $folder, array $credentials, array $config): array;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function createFolder(string $folderPath, array $credentials, array $config): void;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     */
    public function deleteFolder(string $folderPath, array $credentials, array $config): void;

    /**
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{object_key: string, name: string, url: string}
     */
    public function renameFile(string $objectKey, string $newName, array $credentials, array $config): array;

    /**
     * Retrieve storage usage/quota and paginated full file listing for the connected provider.
     *
     * @param  array<string, mixed>  $credentials
     * @param  array<string, mixed>  $config
     * @return array{
     *     provider: string,
     *     account_label: string,
     *     used_bytes: int,
     *     quota_bytes: int|null,
     *     file_count: int|null,
     *     truncated: bool,
     *     next_cursor: string|null,
     *     details: array<string, mixed>,
     *     files: list<array{object_key: string, name: string, url: string, size_bytes: int, mime_type: string, updated_at: string|null}>
     * }
     */
    public function stats(array $credentials, array $config, ?string $cursor = null): array;
}
