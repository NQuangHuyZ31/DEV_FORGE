<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_change_password_with_valid_current_password(): void
    {
        $user = User::factory()->create([
            'password' => 'old-password-123',
        ]);

        $this->actingAs($user, 'api')
            ->postJson('/api/auth/auth/change-password', [
                'current_password' => 'old-password-123',
                'password' => 'new-password-456',
                'password_confirmation' => 'new-password-456',
            ])
            ->assertOk()
            ->assertJsonPath('data.user.has_password', true);

        $user->refresh();
        $this->assertTrue(Hash::check('new-password-456', (string) $user->password));
    }

    public function test_user_cannot_change_password_with_wrong_current_password(): void
    {
        $user = User::factory()->create([
            'password' => 'old-password-123',
        ]);

        $this->actingAs($user, 'api')
            ->postJson('/api/auth/auth/change-password', [
                'current_password' => 'wrong-password',
                'password' => 'new-password-456',
                'password_confirmation' => 'new-password-456',
            ])
            ->assertStatus(422);
    }

    public function test_google_user_without_password_can_set_initial_password(): void
    {
        $user = User::factory()->create([
            'password' => null,
            'google_id' => 'google-123',
        ]);

        $this->actingAs($user, 'api')
            ->postJson('/api/auth/auth/change-password', [
                'password' => 'first-password-789',
                'password_confirmation' => 'first-password-789',
            ])
            ->assertOk()
            ->assertJsonPath('data.user.has_password', true);

        $user->refresh();
        $this->assertTrue(Hash::check('first-password-789', (string) $user->password));
    }

    public function test_changing_password_revokes_previous_refresh_tokens(): void
    {
        $user = User::factory()->create([
            'password' => 'old-password-123',
        ]);

        $loginRes = $this->postJson('/api/auth/auth/login', [
            'email' => $user->email,
            'password' => 'old-password-123',
        ])->assertOk();

        $oldRefreshToken = (string) $loginRes->json('data.refresh_token');

        $this->actingAs($user, 'api')
            ->postJson('/api/auth/auth/change-password', [
                'current_password' => 'old-password-123',
                'password' => 'new-password-456',
                'password_confirmation' => 'new-password-456',
            ])
            ->assertOk();

        $this->postJson('/api/auth/auth/refresh', [
            'refresh_token' => $oldRefreshToken,
        ])->assertStatus(401);
    }
}
