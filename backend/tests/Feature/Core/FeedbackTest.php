<?php

declare(strict_types=1);

namespace Tests\Feature\Core;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FeedbackTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_and_user_can_submit_feedback_and_view_own_tickets(): void
    {
        // Guest can submit feedback
        $this->postJson('/api/core/feedback/submit', [
            'type' => 'bug',
            'subject' => 'Broken mobile layout',
            'message' => 'Sidebar overlaps button on 375px screen.',
            'contact_email' => 'guest@example.com',
            'page_path' => '/json-formatter',
        ])
            ->assertCreated()
            ->assertJsonPath('data.type', 'bug')
            ->assertJsonPath('data.status', 'open')
            ->assertJsonPath('data.page_path', '/json-formatter');

        // Guest cannot access my-tickets
        $this->getJson('/api/core/feedback/my-tickets')->assertUnauthorized();

        $alice = User::factory()->create(['email' => 'alice@example.com']);
        $bob = User::factory()->create(['email' => 'bob@example.com']);

        $this->actingAs($alice, 'api')
            ->postJson('/api/core/feedback/submit', [
                'type' => 'feature',
                'subject' => 'Add YAML diff',
                'message' => 'Would love a YAML diff view in JSON Formatter.',
                'page_path' => '/json-formatter',
            ])
            ->assertCreated()
            ->assertJsonPath('data.contact_email', 'alice@example.com');

        // Alice sees only her own ticket
        $this->actingAs($alice, 'api')
            ->getJson('/api/core/feedback/my-tickets')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.subject', 'Add YAML diff');

        // Bob sees 0 tickets
        $this->actingAs($bob, 'api')
            ->getJson('/api/core/feedback/my-tickets')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_feedback_submission_validates_required_fields(): void
    {
        $this->postJson('/api/core/feedback/submit', [
            'type' => 'invalid_type',
            'subject' => 'ab',
            'message' => 'hi',
        ])->assertStatus(422);
    }
}
