<?php

declare(strict_types=1);

namespace Tests\Feature\ApiClient;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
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

    public function test_proxy_blocks_ipv6_loopback_private_and_mapped_ipv4_urls(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        foreach ([
            'http://[::1]:8000/secret',
            'http://[fc00::1]/secret',
            'http://[fe80::1]/secret',
            'http://[::ffff:127.0.0.1]/secret',
        ] as $blockedUrl) {
            $this->withHeaders($headers)
                ->postJson('/api/api-client/proxy/forward', [
                    'url' => $blockedUrl,
                    'method' => 'GET',
                ])
                ->assertForbidden()
                ->assertJsonPath('proxyError', true);
        }
    }

    public function test_proxy_hides_internal_connection_exception_details(): void
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 7: Failed to connect to 10.0.0.99 port 8080'));

        $user = User::factory()->create();

        $response = $this->withHeaders($this->authHeader($user))
            ->postJson('/api/api-client/proxy/forward', [
                'url' => 'https://example.com/unreachable',
                'method' => 'GET',
            ]);

        $response->assertStatus(502)
            ->assertJsonPath('proxyError', true)
            ->assertJsonPath('message', 'Failed to connect to target URL.');

        $this->assertStringNotContainsString('10.0.0.99', (string) $response->getContent());
    }
}
