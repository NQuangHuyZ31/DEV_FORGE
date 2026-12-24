<?php

declare(strict_types=1);

namespace Tests\Feature\Webhook;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WebhookStudioTest extends TestCase
{
    use RefreshDatabase;

    public function test_creates_endpoint_captures_incoming_webhook_and_replays(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        // 1. Create endpoint
        $createResp = $this->actingAs($owner, 'api')
            ->postJson('/api/webhook/endpoint/create', ['name' => 'Stripe Test'])
            ->assertOk();

        $endpointId = (int) $createResp->json('data.id');
        $token = (string) $createResp->json('data.token');
        $this->assertNotEmpty($token);

        // 2. Customize mock response
        $this->actingAs($owner, 'api')
            ->postJson('/api/webhook/endpoint/update-mock', [
                'endpoint_id' => $endpointId,
                'response_status' => 202,
                'response_content_type' => 'application/json',
                'response_body' => '{"accepted":true}',
                'is_active' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.response_status', 202);

        // 3. Send public incoming webhook
        $this->postJson("/api/webhook/in/hook/{$token}?source=stripe", ['event' => 'invoice.paid'], [
            'X-Stripe-Test' => 'yes',
        ])
            ->assertStatus(202)
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Content-Security-Policy', "default-src 'none'; sandbox")
            ->assertExactJson(['accepted' => true]);

        // 4. Owner lists requests; other user gets 404 (IDOR protection)
        $listResp = $this->actingAs($owner, 'api')
            ->getJson("/api/webhook/endpoint/requests?endpoint_id={$endpointId}")
            ->assertOk();

        $requestId = (int) $listResp->json('data.0.id');
        $this->assertSame('POST', $listResp->json('data.0.method'));

        $this->actingAs($other, 'api')
            ->getJson("/api/webhook/endpoint/requests?endpoint_id={$endpointId}")
            ->assertStatus(404);

        // 5. Replay request to external HTTPS target
        Http::fake([
            'https://receiver.example.com/*' => Http::response('OK', 200),
        ]);

        $this->actingAs($owner, 'api')
            ->postJson('/api/webhook/endpoint/replay', [
                'endpoint_id' => $endpointId,
                'request_id' => $requestId,
                'target_url' => 'https://receiver.example.com/hook',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 200);

        // 6. Rotate token invalidates old URL
        $this->actingAs($owner, 'api')
            ->postJson('/api/webhook/endpoint/rotate', ['endpoint_id' => $endpointId])
            ->assertOk();

        $this->postJson("/api/webhook/in/hook/{$token}", ['ping' => 1])->assertStatus(404);
    }
}
