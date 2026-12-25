<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Requests\ResourceIdRequest;
use Modules\Integrations\Http\Requests\CloudStorageBrowseRequest;
use Modules\Integrations\Http\Requests\CloudStorageBulkDestroyRequest;
use Modules\Integrations\Http\Requests\CloudStorageConfirmRequest;
use Modules\Integrations\Http\Requests\CloudStorageDeleteRemoteRequest;
use Modules\Integrations\Http\Requests\CloudStorageFolderRequest;
use Modules\Integrations\Http\Requests\CloudStoragePresignRequest;
use Modules\Integrations\Http\Requests\CloudStorageRenameRequest;
use Modules\Integrations\Http\Requests\CloudStorageSyncRequest;
use Modules\Integrations\Http\Requests\CloudStorageTransferRequest;
use Modules\Integrations\Http\Requests\CloudStorageUploadRequest;
use Modules\Integrations\Services\CloudStorage\CloudStorageService;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Handles cloud image uploads, saved URL listing, and deletion for authenticated users.
 */
class CloudStorageController extends BaseController
{
    public function __construct(
        private readonly CloudStorageService $cloudStorage,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function images(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $provider = $request->query('provider');
            $items = $this->cloudStorage->listImagesForUser(
                $user,
                is_string($provider) && $provider !== '' ? $provider : null,
            );

            return $this->respondSuccess($items, 'Saved cloud images loaded');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function presign(CloudStoragePresignRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            try {
                $data = $this->cloudStorage->presignForUser(
                    $user,
                    (string) $request->validated('provider'),
                    [
                        'filename' => (string) $request->validated('filename'),
                        'mime_type' => (string) $request->validated('mime_type'),
                        'size_bytes' => (int) $request->validated('size_bytes'),
                        ...($request->has('folder') ? ['folder' => (string) ($request->validated('folder') ?? '')] : []),
                    ],
                );

                return $this->respondSuccess($data, 'Presigned upload target generated');
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [401, 403, 422, 502], true)
                    ? $e->getCode()
                    : Response::HTTP_UNPROCESSABLE_ENTITY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function confirm(CloudStorageConfirmRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            try {
                $saved = $this->cloudStorage->confirmForUser($user, $request->validated());

                return $this->respondSuccess($saved, 'Cloud image saved', Response::HTTP_CREATED);
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [401, 403, 422, 502], true)
                    ? $e->getCode()
                    : Response::HTTP_UNPROCESSABLE_ENTITY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function upload(CloudStorageUploadRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $file = $request->file('file');
            if ($file === null) {
                return $this->respondError('Image file is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            try {
                $width = $request->validated('width');
                $height = $request->validated('height');
                $saved = $this->cloudStorage->uploadForUser(
                    $user,
                    (string) $request->validated('provider'),
                    $file,
                    $width !== null ? (int) $width : null,
                    $height !== null ? (int) $height : null,
                );

                return $this->respondSuccess($saved, 'Image uploaded to cloud storage', Response::HTTP_CREATED);
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [401, 403, 422, 502], true)
                    ? $e->getCode()
                    : Response::HTTP_UNPROCESSABLE_ENTITY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }

    #[RoutePolicy(methods: ['DELETE', 'POST'], middleware: ['auth:api'])]
    public function destroy(ResourceIdRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            try {
                $deleted = $this->cloudStorage->deleteImageForUser(
                    $user,
                    (int) $request->validated('id'),
                    filter_var($request->input('delete_remote', true), FILTER_VALIDATE_BOOL),
                );

                if (! $deleted) {
                    return $this->respondError('Saved image not found.', Response::HTTP_NOT_FOUND);
                }

                return $this->respondSuccess(null, 'Saved cloud image deleted');
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [422, 502], true)
                    ? $e->getCode()
                    : Response::HTTP_BAD_GATEWAY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }

    #[RoutePolicy(methods: ['DELETE', 'POST'], middleware: ['auth:api'])]
    public function bulkDestroy(CloudStorageBulkDestroyRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            try {
                $ids = array_map('intval', (array) $request->validated('ids'));
                $deleted = $this->cloudStorage->bulkDeleteImagesForUser(
                    $user,
                    $ids,
                    filter_var($request->input('delete_remote', true), FILTER_VALIDATE_BOOL),
                );

                return $this->respondSuccess(['deleted' => $deleted], 'Saved cloud images deleted');
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [422, 502], true)
                    ? $e->getCode()
                    : Response::HTTP_BAD_GATEWAY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function browse(CloudStorageBrowseRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->cloudStorage->browseForUser($user, (string) $v['provider'], (string) ($v['folder'] ?? '')),
            'Cloud folder loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function transfer(CloudStorageTransferRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->cloudStorage->transferForUser(
                $user,
                (string) $v['source_provider'],
                (string) $v['target_provider'],
                (string) ($v['target_folder'] ?? ''),
                (string) $v['mode'],
                (array) $v['items'],
            ),
            'Cloud transfer completed',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function sync(CloudStorageSyncRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->cloudStorage->syncForUser(
                $user,
                (string) $v['source_provider'],
                (string) ($v['source_folder'] ?? ''),
                (string) $v['target_provider'],
                (string) ($v['target_folder'] ?? ''),
            ),
            'Cloud folder synchronized',
        ));
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api', 'throttle:30,1'])]
    public function deleteRemote(CloudStorageDeleteRemoteRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, function (User $user) use ($v): JsonResponse {
            $this->cloudStorage->deleteRemoteForUser($user, (string) $v['provider'], (string) $v['object_key']);

            return $this->respondSuccess(null, 'Remote cloud file deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function createFolder(CloudStorageFolderRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, function (User $user) use ($v): JsonResponse {
            $this->cloudStorage->createFolderForUser($user, (string) $v['provider'], (string) $v['folder']);

            return $this->respondSuccess(null, 'Cloud folder created');
        });
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api', 'throttle:20,1'])]
    public function deleteFolder(CloudStorageFolderRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, function (User $user) use ($v): JsonResponse {
            $this->cloudStorage->deleteFolderForUser($user, (string) $v['provider'], (string) $v['folder']);

            return $this->respondSuccess(null, 'Cloud folder deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function renameFile(CloudStorageRenameRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->cloudStorage->renameFileForUser(
                $user,
                (string) $v['provider'],
                (string) $v['object_key'],
                (string) $v['new_name'],
            ),
            'Cloud file renamed',
        ));
    }
}
