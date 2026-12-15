<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\ApiClient\Http\Requests\CreateFolderRequest;
use Modules\ApiClient\Http\Requests\RenameFolderRequest;
use Modules\ApiClient\Http\Requests\SaveApiRequestRequest;
use Modules\ApiClient\Services\ApiCollectionService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Requests\ResourceIdRequest;
use Symfony\Component\HttpFoundation\Response;

class CollectionController extends BaseController
{
    public function __construct(
        private readonly ApiCollectionService $service,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function index(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user) => $this->respondSuccess($this->service->getStoreForUser($user), 'API collections loaded'),
        );
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function createFolder(CreateFolderRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $parentId = $request->validated('parent_id');
            $folder = $this->service->createFolder(
                $user,
                (string) $request->validated('name'),
                $parentId !== null ? (int) $parentId : null,
            );
            if ($folder === null) {
                return $this->respondError('Parent folder not found.', Response::HTTP_NOT_FOUND);
            }

            return $this->respondSuccess($folder, 'Folder created', Response::HTTP_CREATED);
        });
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function renameFolder(RenameFolderRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $folder = $this->service->renameFolder($user, (int) $request->validated('id'), (string) $request->validated('name'));
            if ($folder === null) {
                return $this->respondError('Folder not found.', Response::HTTP_NOT_FOUND);
            }

            return $this->respondSuccess($folder, 'Folder renamed');
        });
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function deleteFolder(ResourceIdRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            if (! $this->service->deleteFolder($user, (int) $request->validated('id'))) {
                return $this->respondError('Cannot delete folder.', Response::HTTP_BAD_REQUEST);
            }

            return $this->respondSuccess(null, 'Folder deleted');
        });
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function saveRequest(SaveApiRequestRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $saved = $this->service->saveRequest($user, $request->validated());
            if ($saved === null) {
                return $this->respondError('Target folder not found.', Response::HTTP_NOT_FOUND);
            }

            return $this->respondSuccess($saved, 'Request saved');
        });
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function deleteRequest(ResourceIdRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            if (! $this->service->deleteRequest($user, (int) $request->validated('id'))) {
                return $this->respondError('Saved request not found.', Response::HTTP_NOT_FOUND);
            }

            return $this->respondSuccess(null, 'Request deleted');
        });
    }
}
