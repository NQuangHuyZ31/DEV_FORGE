<?php

declare(strict_types=1);

namespace Tests\Feature\Core;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MaintenanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_maintenance_mode_lifecycle_and_enforcement(): void
    {
        $member = User::factory()->create(['role' => 'user']);
        $admin = User::factory()->create(['role' => 'admin']);

        // 1. Default public state is disabled
        $this->getJson('/api/core/maintenance/current')
            ->assertOk()
            ->assertJsonPath('data.enabled', false);

        // 2. Non-admin cannot toggle maintenance mode
        $this->actingAs($member, 'api')
            ->postJson('/api/core/maintenance/update', ['enabled' => true])
            ->assertStatus(403);

        // 3. Admin enables maintenance mode
        $this->actingAs($admin, 'api')
            ->postJson('/api/core/maintenance/update', [
                'enabled' => true,
                'title' => 'Scheduled Upgrade',
                'message' => 'Upgrading database.',
                'allow_admin_bypass' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.enabled', true)
            ->assertJsonPath('data.title', 'Scheduled Upgrade');

        // 4. Regular user is blocked from tool APIs with 503, while admin bypasses
        $this->actingAs($member, 'api')
            ->getJson('/api/ai/ai/providers')
            ->assertStatus(503);

        $this->actingAs($admin, 'api')
            ->getJson('/api/ai/ai/providers')
            ->assertOk();

        // 5. Public maintenance endpoint remains accessible
        $this->getJson('/api/core/maintenance/current')
            ->assertOk()
            ->assertJsonPath('data.enabled', true);
    }
}
