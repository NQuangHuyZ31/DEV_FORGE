<?php

declare(strict_types=1);

namespace Tests\Feature\Core;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Core\Models\AuditLog;
use Modules\Core\Models\ToolUsageEvent;
use Tests\TestCase;

class TelemetryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_and_authenticated_user_can_track_tool_usage(): void
    {
        $this->postJson('/api/core/telemetry/track', [
            'tool_id' => 'json-formatter',
            'path' => '/json-formatter',
        ])
            ->assertStatus(202)
            ->assertJsonPath('data.recorded', true);

        $user = User::factory()->create();
        $this->actingAs($user, 'api')
            ->postJson('/api/core/telemetry/track', [
                'tool_id' => 'cloud-storage',
                'path' => '/cloud-storage/overview',
            ])
            ->assertStatus(202);

        $this->assertSame(2, ToolUsageEvent::query()->count());
        $this->assertDatabaseHas('tool_usage_events', [
            'tool_id' => 'json-formatter',
            'is_authenticated' => false,
        ]);
        $this->assertDatabaseHas('tool_usage_events', [
            'user_id' => $user->id,
            'tool_id' => 'cloud-storage',
            'is_authenticated' => true,
        ]);
    }

    public function test_telemetry_validates_tool_id_format(): void
    {
        $this->postJson('/api/core/telemetry/track', [
            'tool_id' => 'invalid tool!',
            'path' => '/bad',
        ])->assertStatus(422);
    }

    public function test_batch_endpoint_records_generic_events_and_rejects_unregistered_events(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'api')
            ->postJson('/api/core/telemetry/batch', [
                'events' => [
                    ['event_name' => 'tool.opened', 'tool_id' => 'ai-hub', 'path' => '/ai-hub'],
                    ['event_name' => 'ai.prompt_sent', 'target' => 'gemini', 'properties' => ['tokens' => 120]],
                    ['event_name' => 'search.performed', 'target' => 'home', 'properties' => ['query' => 'jwt']],
                ],
            ])
            ->assertStatus(202)
            ->assertJsonPath('data.recorded', 3);

        $this->assertDatabaseHas('tool_usage_events', [
            'user_id' => $user->id,
            'event_name' => 'ai.prompt_sent',
            'category' => 'ai',
            'target' => 'gemini',
        ]);

        $this->postJson('/api/core/telemetry/batch', [
            'events' => [
                ['event_name' => 'unknown.evil_event'],
            ],
        ])->assertStatus(422);
    }

    public function test_admin_actions_and_failed_login_record_audit_logs(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'email' => 'admin@example.com']);

        $this->postJson('/api/auth/auth/login', [
            'email' => 'admin@example.com',
            'password' => 'wrong-password',
        ])->assertUnauthorized();

        $this->actingAs($admin, 'api')
            ->postJson('/api/core/maintenance/update', ['enabled' => true])
            ->assertOk();

        $this->assertTrue(AuditLog::query()->where('action', 'auth.login_failed')->exists());
        $this->assertTrue(AuditLog::query()->where('action', 'maintenance.updated')->where('user_id', $admin->id)->exists());
    }
}
