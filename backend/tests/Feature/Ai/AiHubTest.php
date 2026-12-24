<?php

declare(strict_types=1);

namespace Tests\Feature\Ai;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiHubTest extends TestCase
{
    use RefreshDatabase;

    public function test_manages_multiple_ai_connections_and_completes_prompts(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        Http::fake([
            'https://generativelanguage.googleapis.com/v1beta/models?*' => Http::response([
                'models' => [
                    ['name' => 'models/gemini-3.5-flash-lite', 'supportedGenerationMethods' => ['generateContent']],
                ],
            ], 200),
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => 'OK']]]]],
            ], 200),
            'https://api.openai.com/*' => Http::response([
                'model' => 'gpt-4o-mini',
                'choices' => [['message' => ['content' => 'SELECT * FROM users LIMIT 10;']]],
            ], 200),
        ]);

        // 0. Fetch live Gemini models
        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/fetch-models', [
                'provider' => 'gemini',
                'api_key' => 'AIzaSyTest1234567890',
            ])
            ->assertOk()
            ->assertJsonPath('data.0', 'gemini-3.5-flash-lite');

        // 1. Save Gemini (first connection becomes default automatically)
        $g = $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/save', [
                'provider' => 'gemini',
                'label' => 'My Gemini',
                'api_key' => 'AIzaSyTest1234567890',
                'model' => 'gemini-3.5-flash-lite',
            ])
            ->assertOk()
            ->assertJsonPath('data.is_default', true);

        $geminiId = (int) $g->json('data.id');
        $this->assertStringNotContainsString('Test1234567890', (string) $g->json('data.masked_key'));

        // 2. Save OpenAI with coding role, temperature & fallback flag
        $o = $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/save', [
                'provider' => 'openai',
                'label' => 'My OpenAI',
                'api_key' => 'sk-test-abcdef123456',
                'model' => 'gpt-4o-mini',
                'temperature' => 0.1,
                'max_tokens' => 4096,
                'task_role' => 'coding',
                'is_default' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.is_default', true)
            ->assertJsonPath('data.task_role', 'coding');

        $openaiId = (int) $o->json('data.id');

        // 3. Test inline credentials, saved connection, toggle, and complete with usage tracking
        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/test-inline', [
                'provider' => 'gemini',
                'api_key' => 'AIzaSyTest1234567890',
                'model' => 'gemini-3.5-flash-lite',
            ])
            ->assertOk()
            ->assertJsonPath('data.ok', true);

        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/test', ['id' => $geminiId])
            ->assertOk()
            ->assertJsonPath('data.ok', true);

        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/complete', ['prompt' => 'Top 10 users', 'task_role' => 'coding'])
            ->assertOk()
            ->assertJsonPath('data.provider', 'openai');

        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/toggle', ['id' => $geminiId, 'is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        // 4. Security: reject plaintext http base_url and model path traversal
        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/save', [
                'provider' => 'custom',
                'label' => 'Insecure HTTP',
                'api_key' => 'sk-test-http',
                'base_url' => 'http://api.example.com/v1',
                'model' => 'gpt-4o-mini',
            ])
            ->assertStatus(422);

        $this->actingAs($owner, 'api')
            ->postJson('/api/ai/ai/test-inline', [
                'provider' => 'gemini',
                'api_key' => 'AIzaSyTest1234567890',
                'model' => '../v1beta/projects',
            ])
            ->assertStatus(422);

        // 5. IDOR protection: other user cannot test or delete owner's AI connection
        $this->actingAs($other, 'api')
            ->postJson('/api/ai/ai/delete', ['id' => $openaiId])
            ->assertStatus(404);
    }
}
