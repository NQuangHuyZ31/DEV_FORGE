<?php

declare(strict_types=1);

namespace Tests\Feature\Theme;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Auth\Services\JwtTokenService;
use Tests\TestCase;

class ThemeManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_fetch_default_current_theme(): void
    {
        $this->getJson('/api/theme/theme/current')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.active_theme', 'default')
            ->assertJsonPath('data.effects_enabled', true);
    }

    public function test_non_admin_user_cannot_update_global_theme(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/theme/theme/update', ['active_theme' => 'winter'])
            ->assertForbidden();
    }

    public function test_admin_user_can_update_global_theme_and_persist(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $token = app(JwtTokenService::class)->issueToken($admin, 'access')['token'];

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/theme/theme/update', [
                'active_theme' => 'tet',
                'effects_enabled' => true,
                'ambient_particles' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.active_theme', 'tet');

        $this->getJson('/api/theme/theme/current')
            ->assertOk()
            ->assertJsonPath('data.active_theme', 'tet');
    }
}
