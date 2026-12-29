<?php

declare(strict_types=1);

namespace Tests\Feature\Core;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Core\Models\AuditLog;
use Modules\Core\Models\FeedbackTicket;
use Tests\TestCase;

class AdminConsoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_is_forbidden_from_admin_console_endpoints(): void
    {
        $member = User::factory()->create(['role' => 'user']);

        $this->actingAs($member, 'api')->getJson('/api/core/admin/overview')->assertStatus(403);
        $this->actingAs($member, 'api')->getJson('/api/core/admin/tickets')->assertStatus(403);
        $this->actingAs($member, 'api')->getJson('/api/core/admin/audit-logs')->assertStatus(403);
        $this->actingAs($member, 'api')->getJson('/api/core/admin/users')->assertStatus(403);
        $this->actingAs($member, 'api')->postJson('/api/core/admin/reply-ticket', [
            'id' => 1,
            'status' => 'resolved',
        ])->assertStatus(403);
    }

    public function test_admin_can_view_overview_reply_ticket_and_list_audit_logs_and_users(): void
    {
        $member = User::factory()->create(['role' => 'user', 'name' => 'Alice Dev', 'email' => 'alice@example.com']);
        $admin = User::factory()->create(['role' => 'admin', 'name' => 'Admin User', 'email' => 'admin@example.com']);

        $this->postJson('/api/core/telemetry/track', ['tool_id' => 'json-formatter', 'path' => '/json-formatter'])
            ->assertStatus(202);

        $ticketRes = $this->actingAs($member, 'api')->postJson('/api/core/feedback/submit', [
            'type' => 'bug',
            'subject' => 'Dark mode border',
            'message' => 'Border looks faint on modal.',
            'page_path' => '/notes',
        ])->assertCreated();

        $ticketId = (int) $ticketRes->json('data.id');

        $this->actingAs($admin, 'api')
            ->getJson('/api/core/admin/overview')
            ->assertOk()
            ->assertJsonPath('data.total_users', 2)
            ->assertJsonPath('data.tool_events_7d', 1)
            ->assertJsonPath('data.open_tickets', 1)
            ->assertJsonPath('data.top_tools.0.tool_id', 'json-formatter');

        $this->actingAs($admin, 'api')
            ->getJson('/api/core/admin/tickets?status=open')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($admin, 'api')
            ->postJson('/api/core/admin/reply-ticket', [
                'id' => $ticketId,
                'status' => 'resolved',
                'admin_reply' => 'Fixed in latest deploy.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'resolved')
            ->assertJsonPath('data.admin_reply', 'Fixed in latest deploy.')
            ->assertJsonPath('data.handled_by.name', 'Admin User')
            ->assertJsonPath('data.submitted_by.name', 'Alice Dev');

        $this->assertSame('resolved', FeedbackTicket::query()->find($ticketId)?->status);
        $this->assertTrue(AuditLog::query()->where('action', 'feedback.replied')->exists());

        $this->actingAs($admin, 'api')
            ->getJson('/api/core/admin/audit-logs')
            ->assertOk()
            ->assertJsonPath('data.0.action', 'feedback.replied');

        $this->actingAs($admin, 'api')
            ->getJson('/api/core/admin/users?q=alice')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'alice@example.com');
    }
}
