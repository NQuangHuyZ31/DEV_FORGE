<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Modules\Auth\Services\JwtTokenService;
use Tests\TestCase;

class GitHubIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaderFor(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user)['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_and_unconnected_user_cannot_read_github_endpoints(): void
    {
        $this->getJson('/api/integrations/github/branches?owner=octocat&repo=hello-world')->assertUnauthorized();

        $user = User::factory()->create();
        $this->getJson('/api/integrations/github/branches?owner=octocat&repo=hello-world', $this->authHeaderFor($user))
            ->assertStatus(403)
            ->assertJsonPath('success', false);
    }

    public function test_connected_user_can_pin_repo_read_branches_commits_and_never_receive_raw_token(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeaderFor($user);

        Http::fake([
            'https://api.github.com/user' => Http::response(['login' => 'devforge-bot', 'name' => 'DevForge Bot'], 200),
            'https://api.github.com/user/repos*' => Http::response([
                ['full_name' => 'octocat/hello-world', 'name' => 'hello-world', 'private' => true, 'default_branch' => 'main', 'html_url' => 'https://github.com/octocat/hello-world'],
            ], 200),
            'https://api.github.com/repos/octocat/hello-world' => Http::response([
                'full_name' => 'octocat/hello-world',
                'default_branch' => 'main',
                'private' => true,
                'html_url' => 'https://github.com/octocat/hello-world',
            ], 200),
            'https://api.github.com/repos/octocat/hello-world/branches*' => Http::response([
                ['name' => 'main', 'protected' => true, 'commit' => ['sha' => 'abc1234']],
            ], 200),
            'https://api.github.com/repos/octocat/hello-world/commits*' => Http::response([
                [
                    'sha' => 'abc1234567890',
                    'html_url' => 'https://github.com/octocat/hello-world/commit/abc1234',
                    'commit' => ['message' => 'feat: init', 'author' => ['name' => 'Octo', 'date' => '2026-12-17T00:00:00Z']],
                ],
            ], 200),
            'https://api.github.com/repos/octocat/missing' => Http::response(['message' => 'Not Found'], 404),
        ]);

        $connect = $this->postJson('/api/integrations/integration/connect', [
            'provider' => 'github',
            'token' => 'ghp_secret_token_1234567890',
        ], $headers);
        $connect->assertOk()->assertJsonPath('data.account_username', 'devforge-bot');
        $this->assertStringNotContainsString('ghp_secret_token_1234567890', $connect->getContent());

        $this->postJson('/api/integrations/integration/pin', [
            'provider' => 'github',
            'resource_key' => 'octocat/hello-world',
        ], $headers)->assertCreated();

        $this->getJson('/api/integrations/github/repos', $headers)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.full_name', 'octocat/hello-world');

        $this->getJson('/api/integrations/github/branches?owner=octocat&repo=hello-world', $headers)
            ->assertOk()
            ->assertJsonPath('data.repo.default_branch', 'main')
            ->assertJsonCount(1, 'data.branches');

        $this->getJson('/api/integrations/github/commits?owner=octocat&repo=hello-world&branch=main', $headers)
            ->assertOk()
            ->assertJsonPath('data.0.short_sha', 'abc1234');

        $this->getJson('/api/integrations/github/branches?owner=octocat&repo=missing', $headers)
            ->assertStatus(404)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Not Found');
    }
}
