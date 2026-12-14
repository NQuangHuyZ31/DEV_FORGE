<?php

declare(strict_types=1);

namespace Tests\Feature\Notes;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Auth\Services\JwtTokenService;
use Modules\Notes\Models\NoteFolder;
use Tests\TestCase;

class NotesManagementTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_access_notes(): void
    {
        $this->getJson('/api/notes/note/index')->assertUnauthorized();
    }

    public function test_user_can_crud_folders_and_notes(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $indexRes = $this->withHeaders($headers)
            ->getJson('/api/notes/note/index')
            ->assertOk()
            ->assertJsonPath('success', true);

        $defaultFolderId = (int) $indexRes->json('data.folders.0.id');

        $folderRes = $this->withHeaders($headers)
            ->postJson('/api/notes/note/create-folder', ['name' => 'Work'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Work');

        $folderId = (int) $folderRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/notes/note/rename-folder', ['id' => $folderId, 'name' => 'Engineering'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Engineering');

        $noteRes = $this->withHeaders($headers)
            ->postJson('/api/notes/note/save-note', [
                'folder_id' => $folderId,
                'title' => 'Deploy Checklist',
                'content' => '# Checklist\n- Run tests',
                'tags' => ['devops', 'release'],
                'is_pinned' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Deploy Checklist')
            ->assertJsonPath('data.isPinned', true);

        $noteId = (int) $noteRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/notes/note/delete-folder', ['id' => $folderId])
            ->assertOk();

        $afterDelete = $this->withHeaders($headers)->getJson('/api/notes/note/index')->assertOk();
        $this->assertEquals((string) $defaultFolderId, $afterDelete->json('data.notes.0.folderId'));

        $this->withHeaders($headers)
            ->postJson('/api/notes/note/delete-note', ['id' => $noteId])
            ->assertOk();
    }

    public function test_user_cannot_modify_another_users_note_folder(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $folder = NoteFolder::query()->create(['user_id' => $owner->id, 'name' => 'Private']);

        $this->withHeaders($this->authHeader($other))
            ->postJson('/api/notes/note/rename-folder', ['id' => $folder->id, 'name' => 'Hacked'])
            ->assertNotFound();
    }
}
