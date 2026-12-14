<?php

declare(strict_types=1);

namespace Modules\Notes\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
use Modules\Notes\Models\Note;
use Modules\Notes\Models\NoteFolder;

interface NotesRepositoryInterface
{
    /**
     * @return Collection<int, NoteFolder>
     */
    public function getFoldersForUser(int $userId): Collection;

    /**
     * @return Collection<int, Note>
     */
    public function getNotesForUser(int $userId): Collection;

    public function findFolderForUser(int $userId, int $folderId): ?NoteFolder;

    public function createFolder(int $userId, string $name): NoteFolder;

    public function renameFolder(NoteFolder $folder, string $name): NoteFolder;

    public function reassignNotes(int $userId, int $fromFolderId, int $toFolderId): void;

    public function deleteFolder(NoteFolder $folder): void;

    public function findNoteForUser(int $userId, int $noteId): ?Note;

    /**
     * @param array<string, mixed> $attributes
     */
    public function saveNote(int $userId, array $attributes, ?int $noteId = null): Note;

    public function deleteNote(Note $note): void;
}
