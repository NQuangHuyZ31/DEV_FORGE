<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class AuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_fetch_me_and_logout_with_jwt(): void
    {
        $register = $this->postJson('/api/auth/auth/register', [
            'name' => 'Nguyen Van A',
            'email' => 'dev@devforge.io',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ]);

        $register->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', 'dev@devforge.io');

        $token = $register->json('data.access_token');
        $refreshToken = $register->json('data.refresh_token');
        $this->assertNotEmpty($token);
        $this->assertNotEmpty($refreshToken);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'dev@devforge.io');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/auth/logout', ['refresh_token' => $refreshToken])
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/auth/me')
            ->assertUnauthorized();

        $this->postJson('/api/auth/auth/refresh', ['refresh_token' => $refreshToken])
            ->assertUnauthorized();
    }

    public function test_refresh_token_rotates_without_requiring_valid_access_token(): void
    {
        $register = $this->postJson('/api/auth/auth/register', [
            'name' => 'Refresh User',
            'email' => 'refresh@devforge.io',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ])->assertCreated();

        $refreshToken = $register->json('data.refresh_token');

        // Refresh without Authorization header (simulating expired access_token)
        $refreshed = $this->postJson('/api/auth/auth/refresh', [
            'refresh_token' => $refreshToken,
        ])->assertOk();

        $newAccess = $refreshed->json('data.access_token');
        $newRefresh = $refreshed->json('data.refresh_token');

        $this->assertNotEmpty($newAccess);
        $this->assertNotEmpty($newRefresh);
        $this->assertNotSame($refreshToken, $newRefresh);

        // Old refresh token is revoked after rotation
        $this->postJson('/api/auth/auth/refresh', ['refresh_token' => $refreshToken])
            ->assertUnauthorized();

        // New access token works
        $this->withHeader('Authorization', "Bearer {$newAccess}")
            ->getJson('/api/auth/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'refresh@devforge.io');
    }

    public function test_two_factor_setup_confirm_challenge_and_recovery_code(): void
    {
        $user = User::factory()->create([
            'email' => '2fa@devforge.io',
            'password' => 'secret1234',
        ]);

        $login = $this->postJson('/api/auth/auth/login', [
            'email' => '2fa@devforge.io',
            'password' => 'secret1234',
        ])->assertOk();

        $token = $login->json('data.access_token');

        $setup = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/two-factor/setup')
            ->assertOk();

        $secret = $setup->json('data.secret');
        $otp = app(Google2FA::class)->getCurrentOtp($secret);

        $confirm = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/two-factor/confirm', ['code' => $otp])
            ->assertOk();

        $recoveryCodes = $confirm->json('data.recovery_codes');
        $this->assertCount(8, $recoveryCodes);

        // Next login requires 2FA challenge
        $challengeLogin = $this->postJson('/api/auth/auth/login', [
            'email' => '2fa@devforge.io',
            'password' => 'secret1234',
        ])->assertOk()
            ->assertJsonPath('data.requires_2fa', true);

        $challengeToken = $challengeLogin->json('data.challenge_token');

        // Verify using a single-use recovery code
        $this->postJson('/api/auth/two-factor/verify-challenge', [
            'challenge_token' => $challengeToken,
            'code' => $recoveryCodes[0],
        ])->assertOk()
            ->assertJsonStructure(['data' => ['access_token', 'user']]);

        // Reusing the same recovery code fails
        $this->postJson('/api/auth/two-factor/verify-challenge', [
            'challenge_token' => $challengeToken,
            'code' => $recoveryCodes[0],
        ])->assertUnauthorized();
    }

    public function test_two_factor_can_be_disabled_via_env_config(): void
    {
        config(['auth_module.two_factor_enabled' => false]);

        $user = User::factory()->create([
            'email' => 'envoff@devforge.io',
            'password' => 'secret1234',
            'two_factor_secret' => 'JBSWY3DPEHPK3PXP',
            'two_factor_confirmed_at' => now(),
        ]);

        // Login skips 2FA challenge when disabled globally
        $login = $this->postJson('/api/auth/auth/login', [
            'email' => $user->email,
            'password' => 'secret1234',
        ])->assertOk()
            ->assertJsonPath('data.requires_2fa', false);

        $token = $login->json('data.access_token');

        // Setup endpoint is blocked when 2FA feature is disabled
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/two-factor/setup')
            ->assertForbidden();
    }

    public function test_google_oauth_callback_issues_jwt_redirect(): void
    {
        $socialiteUser = Mockery::mock(SocialiteUser::class);
        $socialiteUser->shouldReceive('getId')->andReturn('google-12345');
        $socialiteUser->shouldReceive('getEmail')->andReturn('google@devforge.io');
        $socialiteUser->shouldReceive('getName')->andReturn('Google User');
        $socialiteUser->shouldReceive('getAvatar')->andReturn('https://example.com/avatar.png');

        $provider = Mockery::mock();
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($socialiteUser);

        Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

        $response = $this->get('/api/auth/google-auth/callback');
        $response->assertRedirect();

        $location = (string) $response->headers->get('Location');
        $this->assertStringContainsString('/auth/callback#token=', $location);
        $this->assertDatabaseHas('users', [
            'email' => 'google@devforge.io',
            'google_id' => 'google-12345',
        ]);
    }

    public function test_login_is_rate_limited_after_too_many_attempts(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/auth/login', [
                'email' => 'missing@devforge.io',
                'password' => 'wrong-password',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/auth/auth/login', [
            'email' => 'missing@devforge.io',
            'password' => 'wrong-password',
        ])->assertTooManyRequests();
    }

    public function test_two_factor_verify_challenge_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/two-factor/verify-challenge', [
                'challenge_token' => 'invalid-token',
                'code' => '000000',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/auth/two-factor/verify-challenge', [
            'challenge_token' => 'invalid-token',
            'code' => '000000',
        ])->assertTooManyRequests();
    }

    public function test_cors_blocks_unapproved_vercel_wildcard_origin_and_allows_official_origin(): void
    {
        $blocked = $this->withHeaders(['Origin' => 'https://dev-forge-evil.vercel.app'])
            ->getJson('/api/auth/auth/config');
        $blocked->assertOk();
        $this->assertNull($blocked->headers->get('Access-Control-Allow-Origin'));

        $allowed = $this->withHeaders(['Origin' => 'https://dev-forge-pied.vercel.app'])
            ->getJson('/api/auth/auth/config');
        $allowed->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'https://dev-forge-pied.vercel.app');
    }

    public function test_authenticated_user_can_persist_ui_preferences(): void
    {
        $this->putJson('/api/auth/auth/preferences', ['pinned_tools' => ['json-formatter']])
            ->assertUnauthorized();

        $user = User::factory()->create([
            'email' => 'prefs@devforge.io',
            'password' => 'secret1234',
        ]);

        $login = $this->postJson('/api/auth/auth/login', [
            'email' => $user->email,
            'password' => 'secret1234',
        ])->assertOk();

        $token = $login->json('data.access_token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/auth/auth/preferences', [
                'pinned_tools' => ['json-formatter', 'uuid'],
                'collapsed_groups' => ['devops'],
            ])
            ->assertOk()
            ->assertJsonPath('data.user.ui_preferences.pinned_tools', ['json-formatter', 'uuid'])
            ->assertJsonPath('data.user.ui_preferences.collapsed_groups', ['devops']);

        $this->assertSame(['json-formatter', 'uuid'], $user->fresh()?->ui_preferences['pinned_tools'] ?? null);

        \Illuminate\Support\Facades\Auth::forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/auth/me')
            ->assertOk()
            ->assertJsonPath('data.ui_preferences.pinned_tools', ['json-formatter', 'uuid']);
    }
}
