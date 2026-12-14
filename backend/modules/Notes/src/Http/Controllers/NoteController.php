<?php

declare(strict_types=1);

namespace Modules\Notes\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Notes\Http\Requests\CreateNoteFolderRequest;
use Modules\Notes\Http\Requests\NoteIdActionRequest;
use Modules\Notes\Http\Requests\RenameNoteFolderRequest;
use Modules\Notes\Http\Requests\SaveNoteRequest;
use Modules\Notes\Services\NotesService;
use Symfony\Component\HttpFoundation\Response;

class NoteController extends BaseController
{
    public function __construct(
        private readonly NotesService $service,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function index(Request $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        return $this->respondSuccess($this->service->getStoreForUser($user), 'Notes loaded');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function createFolder(CreateNoteFolderRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $folder = $this->service->createFolder($user, (string) $request->validated('name'));

        return $this->respondSuccess($folder, 'Folder created', Response::HTTP_CREATED);
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function renameFolder(RenameNoteFolderRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $folder = $this->service->renameFolder($user, (int) $request->validated('id'), (string) $request->validated('name'));
        if ($folder === null) {
            return $this->respondError('Folder not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->respondSuccess($folder, 'Folder renamed');
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function deleteFolder(NoteIdActionRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        if (! $this->service->deleteFolder($user, (int) $request->validated('id'))) {
            return $this->respondError('Cannot delete folder.', Response::HTTP_BAD_REQUEST);
        }

        return $this->respondSuccess(null, 'Folder deleted');
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function saveNote(SaveNoteRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $saved = $this->service->saveNote($user, $request->validated());
        if ($saved === null) {
            return $this->respondError('Target folder not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->respondSuccess($saved, 'Note saved');
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function deleteNote(NoteIdActionRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        if (! $this->service->deleteNote($user, (int) $request->validated('id'))) {
            return $this->respondError('Note not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->respondSuccess(null, 'Note deleted');
    }
}
