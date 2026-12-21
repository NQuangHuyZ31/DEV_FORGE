<?php

declare(strict_types=1);

namespace Modules\Notes\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Modules\Notes\Models\Note;
use Modules\Notes\Models\NoteFolder;
use Modules\Notes\Repositories\Interfaces\NotesRepositoryInterface;

class NotesService
{
    public function __construct(
        private readonly NotesRepositoryInterface $repository,
    ) {}

    /**
     * @return array{folders: array<int, array<string, mixed>>, notes: array<int, array<string, mixed>>}
     */
    public function getStoreForUser(User $user): array
    {
        $folders = $this->repository->getFoldersForUser($user->id);
        if ($folders->isEmpty()) {
            $this->repository->createFolder($user->id, 'General');
            $folders = $this->repository->getFoldersForUser($user->id);
        }

        $notes = $this->repository->getNotesForUser($user->id);

        return [
            'folders' => $folders->map(fn (NoteFolder $f): array => $this->formatFolder($f))->all(),
            'notes' => $notes->map(fn (Note $n): array => $this->formatNote($n))->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createFolder(User $user, string $name): array
    {
        return $this->formatFolder($this->repository->createFolder($user->id, trim($name)));
    }

    /**
     * @return array<string, mixed>|null
     */
    public function renameFolder(User $user, int $folderId, string $name): ?array
    {
        $folder = $this->repository->findFolderForUser($user->id, $folderId);
        if (! $folder instanceof NoteFolder) {
            return null;
        }

        return $this->formatFolder($this->repository->renameFolder($folder, trim($name)));
    }

    public function deleteFolder(User $user, int $folderId): bool
    {
        $folders = $this->repository->getFoldersForUser($user->id);
        if ($folders->count() <= 1) {
            return false;
        }

        $target = $folders->firstWhere('id', $folderId);
        $fallback = $folders->first(fn (NoteFolder $f): bool => $f->id !== $folderId);
        if (! $target instanceof NoteFolder || ! $fallback instanceof NoteFolder) {
            return false;
        }

        DB::transaction(function () use ($user, $target, $fallback): void {
            $this->repository->reassignNotes($user->id, $target->id, $fallback->id);
            $this->repository->deleteFolder($target);
        });

        return true;
    }

    /**
     * @param array<string, mixed> $validated
     * @return array<string, mixed>|null
     */
    public function saveNote(User $user, array $validated): ?array
    {
        $folderId = (int) $validated['folder_id'];
        if (! $this->repository->findFolderForUser($user->id, $folderId) instanceof NoteFolder) {
            return null;
        }

        $saved = $this->repository->saveNote(
            $user->id,
            [
                'folder_id' => $folderId,
                'title' => trim((string) $validated['title']),
                'type' => in_array($validated['type'] ?? 'markdown', ['markdown', 'document', 'sheet'], true) ? (string) ($validated['type'] ?? 'markdown') : 'markdown',
                'content' => (string) ($validated['content'] ?? ''),
                'tags' => array_values(array_filter(array_map('strval', $validated['tags'] ?? []))),
                'is_pinned' => (bool) ($validated['is_pinned'] ?? false),
            ],
            isset($validated['id']) ? (int) $validated['id'] : null,
        );

        return $this->formatNote($saved);
    }

    public function deleteNote(User $user, int $noteId): bool
    {
        $note = $this->repository->findNoteForUser($user->id, $noteId);
        if (! $note instanceof Note) {
            return false;
        }

        $this->repository->deleteNote($note);

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatFolder(NoteFolder $folder): array
    {
        return [
            'id' => (string) $folder->id,
            'name' => $folder->name,
            'createdAt' => $folder->created_at?->toISOString() ?? now()->toISOString(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatNote(Note $note): array
    {
        return [
            'id' => (string) $note->id,
            'folderId' => (string) $note->folder_id,
            'title' => $note->title,
            'type' => is_string($note->type) && $note->type !== '' ? $note->type : 'markdown',
            'content' => $note->content ?? '',
            'tags' => is_array($note->tags) ? $note->tags : [],
            'isPinned' => (bool) $note->is_pinned,
            'updatedAt' => $note->updated_at?->toISOString() ?? now()->toISOString(),
        ];
    }
}
