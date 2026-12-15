<?php

declare(strict_types=1);

namespace Tests\Feature\ApiClient;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Auth\Services\JwtTokenService;
use Tests\TestCase;

class ApiClientCollectionTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_access_collections(): void
    {
        $this->getJson('/api/api-client/collection/index')
            ->assertUnauthorized();
    }

    public function test_user_can_create_rename_delete_folders_and_save_requests(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $indexRes = $this->withHeaders($headers)
            ->getJson('/api/api-client/collection/index')
            ->assertOk()
            ->assertJsonPath('success', true);

        $defaultFolderId = (int) $indexRes->json('data.folders.0.id');
        $this->assertGreaterThan(0, $defaultFolderId);

        $createFolderRes = $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/create-folder', ['name' => 'Auth APIs'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Auth APIs');

        $newFolderId = (int) $createFolderRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/rename-folder', ['id' => $newFolderId, 'name' => 'Authentication'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Authentication');

        $saveRes = $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/save-request', [
                'folder_id' => $newFolderId,
                'name' => 'Login',
                'method' => 'POST',
                'url' => 'https://api.devforge.dev/login',
                'payload' => ['bodyType' => 'json', 'bodyContent' => '{"email":"a@b.com"}'],
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Login')
            ->assertJsonPath('data.folderId', (string) $newFolderId);

        $savedId = (int) $saveRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/delete-folder', ['id' => $newFolderId])
            ->assertOk();

        $afterDelete = $this->withHeaders($headers)
            ->getJson('/api/api-client/collection/index')
            ->assertOk();

        $this->assertCount(1, $afterDelete->json('data.folders'));
        $this->assertEquals((string) $defaultFolderId, $afterDelete->json('data.requests.0.folderId'));

        $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/delete-request', ['id' => $savedId])
            ->assertOk();
    }

    public function test_user_cannot_modify_another_users_folder(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $folder = \Modules\ApiClient\Models\ApiFolder::query()->create([
            'user_id' => $owner->id,
            'name' => 'Private',
        ]);

        $this->withHeaders($this->authHeader($other))
            ->postJson('/api/api-client/collection/rename-folder', ['id' => $folder->id, 'name' => 'Hacked'])
            ->assertNotFound();
    }

    public function test_user_can_create_nested_multi_level_folders_and_reparent_on_delete(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $rootRes = $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/create-folder', ['name' => 'Auth'])
            ->assertCreated();
        $rootId = (int) $rootRes->json('data.id');

        $subRes = $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/create-folder', ['name' => 'OAuth', 'parent_id' => $rootId])
            ->assertCreated()
            ->assertJsonPath('data.parentId', (string) $rootId);
        $subId = (int) $subRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/api-client/collection/delete-folder', ['id' => $rootId])
            ->assertOk();

        $indexRes = $this->withHeaders($headers)->getJson('/api/api-client/collection/index')->assertOk();
        $sub = collect($indexRes->json('data.folders'))->firstWhere('id', (string) $subId);
        $this->assertNotNull($sub);
        $this->assertNull($sub['parentId']);
    }
}
