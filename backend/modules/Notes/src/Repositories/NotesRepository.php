<?php

declare(strict_types=1);

namespace Modules\Notes\Repositories;

use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Notes\Models\Note;
use Modules\Notes\Models\NoteFolder;
use Modules\Notes\Repositories\Interfaces\NotesRepositoryInterface;

class NotesRepository extends BaseRepository implements NotesRepositoryInterface
{
    public function __construct(
        NoteFolder $model,
        private readonly Note $noteModel,
    ) {
        parent::__construct($model);
    }

    public function getFoldersForUser(int $userId): Collection
    {
        return $this->query()
            ->where('user_id', $userId)
            ->orderBy('id')
            ->get();
    }

    public function getNotesForUser(int $userId): Collection
    {
        return $this->noteModel->newQuery()
            ->where('user_id', $userId)
            ->orderByDesc('is_pinned')
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findFolderForUser(int $userId, int $folderId): ?NoteFolder
    {
        /** @var NoteFolder|null $folder */
        $folder = $this->query()
            ->where('user_id', $userId)
            ->where('id', $folderId)
            ->first();

        return $folder;
    }

    public function createFolder(int $userId, string $name): NoteFolder
    {
        /** @var NoteFolder $folder */
        $folder = $this->create(['user_id' => $userId, 'name' => $name]);

        return $folder;
    }

    public function renameFolder(NoteFolder $folder, string $name): NoteFolder
    {
        $folder->update(['name' => $name]);

        return $folder->refresh();
    }

    public function reassignNotes(int $userId, int $fromFolderId, int $toFolderId): void
    {
        $this->noteModel->newQuery()
            ->where('user_id', $userId)
            ->where('folder_id', $fromFolderId)
            ->update(['folder_id' => $toFolderId]);
    }

    public function deleteFolder(NoteFolder $folder): void
    {
        $folder->delete();
    }

    public function findNoteForUser(int $userId, int $noteId): ?Note
    {
        /** @var Note|null $note */
        $note = $this->noteModel->newQuery()
            ->where('user_id', $userId)
            ->where('id', $noteId)
            ->first();

        return $note;
    }

    public function saveNote(int $userId, array $attributes, ?int $noteId = null): Note
    {
        if ($noteId !== null) {
            $existing = $this->findNoteForUser($userId, $noteId);
            if ($existing instanceof Note) {
                $existing->update($attributes);

                return $existing->refresh();
            }
        }

        /** @var Note $created */
        $created = $this->noteModel->newQuery()->create([...$attributes, 'user_id' => $userId]);

        return $created;
    }

    public function deleteNote(Note $note): void
    {
        $note->delete();
    }
}
