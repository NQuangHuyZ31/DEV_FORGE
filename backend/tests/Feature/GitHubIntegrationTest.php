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

    public function test_authenticated_user_can_connect_github_pin_repo_and_never_receive_raw_token(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeaderFor($user);

        Http::fake([
            'https://api.github.com/user' => Http::response(['login' => 'devforge-bot', 'name' => 'DevForge Bot'], 200),
        ]);

        $connect = $this->postJson('/api/integrations/integration/connect', [
            'provider' => 'github',
            'token' => 'ghp_secret_token_1234567890',
        ], $headers);

        $connect->assertOk()
            ->assertJsonPath('data.connected', true)
            ->assertJsonPath('data.account_username', 'devforge-bot');
        $this->assertStringNotContainsString('ghp_secret_token_1234567890', $connect->getContent());

        $pin = $this->postJson('/api/integrations/integration/pin', [
            'provider' => 'github',
            'resource_key' => 'NQuangHuyZ31/DEV_FORGE',
            'label' => 'DevForge Main',
        ], $headers);

        $pin->assertCreated()->assertJsonPath('data.resource_key', 'NQuangHuyZ31/DEV_FORGE');

        $status = $this->getJson('/api/integrations/integration/status', $headers);
        $status->assertOk()
            ->assertJsonCount(1, 'data.connections')
            ->assertJsonCount(1, 'data.pinned_resources');
        $this->assertStringNotContainsString('ghp_secret_token_1234567890', $status->getContent());
    }

    public function test_guest_and_authenticated_users_can_read_github_branches_and_commits(): void
    {
        Http::fake([
            'https://api.github.com/repos/octocat/hello-world' => Http::response([
                'full_name' => 'octocat/hello-world',
                'default_branch' => 'main',
                'private' => false,
                'html_url' => 'https://github.com/octocat/hello-world',
            ], 200),
            'https://api.github.com/repos/octocat/hello-world/branches*' => Http::response([
                ['name' => 'main', 'protected' => true, 'commit' => ['sha' => 'abc1234']],
                ['name' => 'feature', 'protected' => false, 'commit' => ['sha' => 'def5678']],
            ], 200),
            'https://api.github.com/repos/octocat/hello-world/commits*' => Http::response([
                [
                    'sha' => 'abc1234567890',
                    'html_url' => 'https://github.com/octocat/hello-world/commit/abc1234',
                    'commit' => ['message' => 'feat: init', 'author' => ['name' => 'Octo', 'date' => '2026-12-17T00:00:00Z']],
                ],
            ], 200),
        ]);

        $branches = $this->getJson('/api/integrations/github/branches?owner=octocat&repo=hello-world');
        $branches->assertOk()
            ->assertJsonPath('data.repo.default_branch', 'main')
            ->assertJsonCount(2, 'data.branches');

        $commits = $this->getJson('/api/integrations/github/commits?owner=octocat&repo=hello-world&branch=main');
        $commits->assertOk()
            ->assertJsonPath('data.0.short_sha', 'abc1234')
            ->assertJsonPath('data.0.message', 'feat: init');
    }

    public function test_github_api_errors_return_structured_json_instead_of_500(): void
    {
        Http::fake([
            'https://api.github.com/repos/octocat/missing' => Http::response(['message' => 'Not Found'], 404),
        ]);

        $res = $this->getJson('/api/integrations/github/branches?owner=octocat&repo=missing');
        $res->assertStatus(404)->assertJsonPath('success', false)->assertJsonPath('message', 'Not Found');
    }
}
