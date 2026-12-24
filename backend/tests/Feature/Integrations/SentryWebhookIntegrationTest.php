<?php

declare(strict_types=1);

namespace Tests\Feature\Integrations;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SentryWebhookIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_sentry_incoming_webhook_auto_notifies_telegram_and_supports_rotation(): void
    {
        $user = User::factory()->create();

        Http::fake([
            'https://sentry.io/api/0/organizations/devforge-org/projects/*' => Http::response([
                ['id' => '1', 'slug' => 'dev-forge', 'name' => 'DevForge', 'platform' => 'javascript'],
            ], 200),
            'https://api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        // 1. Save a Telegram webhook with notify_on_down = true & sentry event enabled
        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/ops/save-webhook', [
                'name' => 'Ops Telegram',
                'channel' => 'telegram',
                'target' => '123456:ABC-DEF',
                'chat_id' => '-10012345',
                'notify_on_down' => true,
                'events' => ['uptime', 'ssl', 'deploy', 'sentry'],
            ])
            ->assertOk();

        // 2. Connect Sentry and verify webhook_url is generated
        $connectResp = $this->actingAs($user, 'api')
            ->postJson('/api/integrations/ops/connect-sentry', [
                'token' => 'sntrys_test_token',
                'org_slug' => 'devforge-org',
                'base_url' => 'https://sentry.io',
            ])
            ->assertOk();

        $webhookUrl = (string) $connectResp->json('data.webhook_url');
        $this->assertStringContainsString('/api/integrations/ops/sentry-webhook?token=', $webhookUrl);

        parse_str((string) parse_url($webhookUrl, PHP_URL_QUERY), $query);
        $token = (string) ($query['token'] ?? '');
        $this->assertNotEmpty($token);

        // 3. Invalid token is rejected
        $this->postJson('/api/integrations/ops/sentry-webhook?token=invalid-token', [
            'message' => 'Boom',
        ])->assertStatus(401);

        // 4. Valid Sentry issue.created webhook auto-dispatches to Telegram
        $this->postJson("/api/integrations/ops/sentry-webhook?token={$token}", [
            'action' => 'created',
            'data' => [
                'issue' => [
                    'shortId' => 'DEV-42',
                    'title' => 'TypeError: Cannot read properties of undefined',
                    'culprit' => 'SentryPanel.tsx',
                    'level' => 'error',
                    'permalink' => 'https://sentry.io/issues/42/',
                    'project' => ['slug' => 'dev-forge', 'name' => 'DevForge'],
                ],
            ],
        ], ['Sentry-Hook-Resource' => 'issue'])
            ->assertOk()
            ->assertJsonPath('data.dispatched', true);

        Http::assertSent(static function ($request): bool {
            return str_contains($request->url(), 'api.telegram.org/bot123456:ABC-DEF/sendMessage')
                && str_contains((string) $request['text'], 'DEV-42')
                && str_contains((string) $request['text'], 'TypeError');
        });

        // 5. Resolved issue & installation webhooks are ignored (no spam)
        $this->postJson("/api/integrations/ops/sentry-webhook?token={$token}", [
            'action' => 'resolved',
            'data' => ['issue' => ['shortId' => 'DEV-42', 'title' => 'Resolved']],
        ], ['Sentry-Hook-Resource' => 'issue'])
            ->assertOk()
            ->assertJsonPath('data.dispatched', false);

        $this->postJson("/api/integrations/ops/sentry-webhook?token={$token}", [
            'action' => 'created',
            'data' => ['installation' => ['uuid' => 'abc']],
        ], ['Sentry-Hook-Resource' => 'installation'])
            ->assertOk()
            ->assertJsonPath('data.dispatched', false);

        // 5b. Sentry Internal Integration `error` webhook (data.error) extracts title, location & web_url
        $this->postJson("/api/integrations/ops/sentry-webhook?token={$token}", [
            'action' => 'created',
            'data' => [
                'error' => [
                    'title' => 'ReferenceError: foo is not defined',
                    'culprit' => 'App.tsx',
                    'level' => 'error',
                    'environment' => 'production',
                    'web_url' => 'https://sentry.io/organizations/devforge-org/issues/99/events/1/',
                ],
            ],
        ], ['Sentry-Hook-Resource' => 'error'])
            ->assertOk()
            ->assertJsonPath('data.dispatched', true);

        Http::assertSent(static function ($request): bool {
            return str_contains($request->url(), 'api.telegram.org/bot123456:ABC-DEF/sendMessage')
                && str_contains((string) $request['text'], 'ReferenceError: foo is not defined')
                && str_contains((string) $request['text'], 'Location: App.tsx');
        });

        // 6. Rotating token invalidates the old token
        $rotateResp = $this->actingAs($user, 'api')
            ->postJson('/api/integrations/ops/rotate-sentry-webhook')
            ->assertOk();
        $newUrl = (string) $rotateResp->json('data.webhook_url');
        $this->assertNotSame($webhookUrl, $newUrl);

        $this->postJson("/api/integrations/ops/sentry-webhook?token={$token}", [
            'message' => 'Old token should fail',
        ])->assertStatus(401);
    }
}
