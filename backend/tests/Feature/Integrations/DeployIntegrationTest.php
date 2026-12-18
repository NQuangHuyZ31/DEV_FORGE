<?php

declare(strict_types=1);

namespace Tests\Feature\Integrations;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DeployIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_connects_vercel_and_lists_projects_deployments_logs_redeploy_and_env(): void
    {
        $user = User::factory()->create();

        Http::fake([
            'https://api.vercel.com/v2/user*' => Http::response(['user' => ['username' => 'huydev', 'email' => 'huy@dev.io']], 200),
            'https://api.vercel.com/v9/projects/prj_1/env*' => Http::response([
                'envs' => [
                    ['id' => 'e1', 'key' => 'VITE_API_URL', 'value' => 'https://api.dev.io', 'type' => 'plain', 'target' => ['production']],
                ],
            ], 200),
            'https://api.vercel.com/v9/projects*' => Http::response([
                'projects' => [['id' => 'prj_1', 'name' => 'devforge', 'framework' => 'vite', 'updatedAt' => 1730000000000]],
            ], 200),
            'https://api.vercel.com/v6/deployments*' => Http::response([
                'deployments' => [['uid' => 'dpl_1', 'readyState' => 'READY', 'target' => 'production', 'url' => 'devforge.vercel.app', 'created' => 1730000000000, 'meta' => ['githubCommitRef' => 'main', 'githubCommitMessage' => 'feat: deploy', 'githubCommitSha' => 'abc123456']]],
                'pagination' => ['next' => 1729999000000],
            ], 200),
            'https://api.vercel.com/v2/deployments/dpl_1/events*' => Http::response([
                ['type' => 'stdout', 'created' => 1730000000000, 'payload' => ['text' => 'Build completed']],
            ], 200),
            'https://api.vercel.com/v13/deployments*' => Http::response(['id' => 'dpl_2', 'readyState' => 'QUEUED', 'url' => 'devforge-2.vercel.app'], 200),
        ]);

        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'vercel',
                'credentials' => ['token' => 'vercel_token_123456'],
                'config' => ['team_id' => 'team_abc'],
            ])
            ->assertOk()
            ->assertJsonPath('data.account_username', 'huydev (team_abc)');

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/projects?provider=vercel')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'devforge');

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/deployments?provider=vercel&project_id=prj_1')
            ->assertOk()
            ->assertJsonPath('data.items.0.status', 'ready')
            ->assertJsonPath('data.has_more', true)
            ->assertJsonPath('data.next_cursor', '1729999000000');

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/logs?provider=vercel&project_id=prj_1&deployment_id=dpl_1')
            ->assertOk()
            ->assertJsonPath('data.0.message', 'Build completed');

        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/deploy/redeploy', [
                'provider' => 'vercel',
                'project_id' => 'prj_1',
                'deployment_id' => 'dpl_1',
            ])
            ->assertOk()
            ->assertJsonPath('data.id', 'dpl_2');

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/env?provider=vercel&project_id=prj_1')
            ->assertOk()
            ->assertJsonPath('data.0.key', 'VITE_API_URL');
    }

    public function test_connects_netlify_and_cloudflare_pages_and_blocks_disconnected_access(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/projects?provider=netlify')
            ->assertStatus(422);

        Http::fake([
            'https://api.netlify.com/api/v1/user' => Http::response(['email' => 'dev@netlify.app'], 200),
            'https://api.netlify.com/api/v1/sites*' => Http::response([
                ['id' => 'site_1', 'name' => 'my-netlify-site', 'ssl_url' => 'https://my.netlify.app'],
            ], 200),
            'https://api.cloudflare.com/client/v4/accounts/acc_1/pages/projects*' => Http::response([
                'success' => true,
                'result' => [['name' => 'cf-web', 'subdomain' => 'cf-web.pages.dev']],
            ], 200),
        ]);

        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'netlify',
                'credentials' => ['token' => 'netlify_pat_123456'],
            ])
            ->assertOk();

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/projects?provider=netlify')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'my-netlify-site');

        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'cloudflare_pages',
                'credentials' => ['token' => 'cf_token_123456'],
                'config' => ['account_id' => 'acc_1'],
            ])
            ->assertOk();

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/projects?provider=cloudflare_pages')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'cf-web');

        $this->actingAs($user, 'api')
            ->getJson('/api/integrations/deploy/deployments?provider=netlify&project_id=../../secret')
            ->assertStatus(422);

        $this->actingAs($user, 'api')
            ->postJson('/api/integrations/integration/connect', [
                'provider' => 'aws_s3',
                'credentials' => ['access_key_id' => 'AKIA123456', 'secret_access_key' => 'secret123456'],
                'config' => ['region' => 'us-east-1', 'bucket' => 'my-bucket', 'endpoint' => 'http://127.0.0.1:9000'],
            ])
            ->assertStatus(422);
    }
}
