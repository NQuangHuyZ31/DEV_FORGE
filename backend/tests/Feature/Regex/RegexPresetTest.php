<?php

declare(strict_types=1);

namespace Tests\Feature\Regex;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Auth\Services\JwtTokenService;
use Modules\Regex\Models\RegexPreset;
use Tests\TestCase;

class RegexPresetTest extends TestCase
{
    use RefreshDatabase;

    private function authHeader(User $user): array
    {
        $token = app(JwtTokenService::class)->issueToken($user, 'access')['token'];

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_guest_cannot_access_regex_presets(): void
    {
        $this->getJson('/api/regex/preset/index')->assertUnauthorized();
    }

    public function test_user_can_save_update_list_and_delete_regex_presets(): void
    {
        $user = User::factory()->create();
        $headers = $this->authHeader($user);

        $saveRes = $this->withHeaders($headers)
            ->postJson('/api/regex/preset/save', [
                'name' => 'Order ID',
                'category' => 'custom',
                'pattern' => '^ORD-\\d{4}$',
                'flags' => 'g',
                'description' => 'Matches order codes',
                'sample_text' => 'ORD-1234',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Order ID')
            ->assertJsonPath('data.isCustom', true);

        $presetId = (int) $saveRes->json('data.id');

        $this->withHeaders($headers)
            ->postJson('/api/regex/preset/save', [
                'id' => $presetId,
                'name' => 'Order ID v2',
                'category' => 'validation',
                'pattern' => '^ORD-\\d{6}$',
                'flags' => 'gi',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Order ID v2');

        $this->withHeaders($headers)
            ->getJson('/api/regex/preset/index')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withHeaders($headers)
            ->postJson('/api/regex/preset/delete', ['id' => $presetId])
            ->assertOk();
    }

    public function test_user_cannot_delete_another_users_regex_preset(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $preset = RegexPreset::query()->create([
            'user_id' => $owner->id,
            'name' => 'Private',
            'category' => 'custom',
            'pattern' => '^abc$',
            'flags' => 'g',
        ]);

        $this->withHeaders($this->authHeader($other))
            ->postJson('/api/regex/preset/delete', ['id' => $preset->id])
            ->assertNotFound();
    }
}
