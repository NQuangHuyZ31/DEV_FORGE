<?php

declare(strict_types=1);

namespace Tests\Feature\ApiClient;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Auth\Services\JwtTokenService;
use Tests\TestCase;

class ApiClientEnvironmentTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_access_environments(): void
    {
        $this->getJson('/api/api-client/environment/index')->assertUnauthorized();
    }

    public function test_user_can_create_activate_and_delete_environment_profiles(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->getJson('/api/api-client/environment/index')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Default');

        $saveRes = $this->withHeaders($headers)
            ->postJson('/api/api-client/environment/save', [
                'name' => 'Staging',
                'variables' => [['id' => 'v1', 'key' => 'baseUrl', 'value' => 'https://staging.devforge.dev', 'enabled' => true]],
                'is_active' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Staging')
            ->assertJsonPath('data.isActive', true);

        $stagingId = (int) $saveRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/api-client/environment/delete', ['id' => $stagingId])
            ->assertOk();
    }
}
