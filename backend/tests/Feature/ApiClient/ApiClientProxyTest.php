<?php

declare(strict_types=1);

namespace Tests\Feature\ApiClient;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Modules\Auth\Services\JwtTokenService;
use Tests\TestCase;

class ApiClientProxyTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_use_proxy(): void
    {
        $this->postJson('/api/api-client/proxy/forward', [
            'url' => 'https://jsonplaceholder.typicode.com/posts/1',
            'method' => 'GET',
        ])->assertUnauthorized();
    }

    public function test_proxy_blocks_ssrf_private_and_metadata_urls(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->postJson('/api/api-client/proxy/forward', [
                'url' => 'http://127.0.0.1:8000/secret',
                'method' => 'GET',
            ])
            ->assertForbidden()
            ->assertJsonPath('proxyError', true);

        $this->withHeaders($headers)
            ->postJson('/api/api-client/proxy/forward', [
                'url' => 'http://169.254.169.254/latest/meta-data/',
                'method' => 'GET',
            ])
            ->assertForbidden()
            ->assertJsonPath('proxyError', true);
    }

    public function test_proxy_forwards_public_request_and_strips_sensitive_headers(): void
    {
        Http::fake([
            'https://example.com/items' => Http::response(['id' => 99], 201, ['Content-Type' => 'application/json']),
        ]);

        $user = User::factory()->create();

        $this->withHeaders($this->authHeader($user))
            ->postJson('/api/api-client/proxy/forward', [
                'url' => 'https://example.com/items',
                'method' => 'POST',
                'headers' => [
                    'Cookie' => 'session=secret',
                    'X-Custom' => 'allowed',
                ],
                'data' => '{"name":"DevForge"}',
            ])
            ->assertOk()
            ->assertJsonPath('status', 201)
            ->assertJsonPath('data.id', 99);

        Http::assertSent(function ($request): bool {
            return $request->url() === 'https://example.com/items'
                && $request->method() === 'POST'
                && $request->hasHeader('X-Custom', 'allowed')
                && ! $request->hasHeader('Cookie');
        });
    }
}
