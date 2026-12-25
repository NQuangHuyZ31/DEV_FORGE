<?php

declare(strict_types=1);

namespace Modules\Auth\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Modules\Auth\Repositories\Interfaces\AuthRepositoryInterface;

/**
 * Coordinates registration, password login, Google OAuth login, and JWT token rotation.
 */
class AuthService
{
    public function __construct(
        private readonly AuthRepositoryInterface $users,
        private readonly JwtTokenService $jwt,
        private readonly TwoFactorService $twoFactor,
    ) {}

    /**
     * @param  array{name: string, email: string, password: string}  $data
     * @return array{access_token: string, refresh_token: string, token_type: string, expires_in: int, user: User}
     */
    public function register(array $data): array
    {
        /** @var User $user */
        $user = $this->users->create([
            'name' => $data['name'],
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
        ]);

        return $this->issueTokenPair($user);
    }

    /**
     * @return array{
     *     ok: bool,
     *     requires_2fa?: bool,
     *     challenge_token?: string,
     *     access_token?: string,
     *     refresh_token?: string,
     *     token_type?: string,
     *     expires_in?: int,
     *     user?: User
     * }
     */
    public function login(string $email, string $password): array
    {
        $user = $this->users->findByEmail(strtolower(trim($email)));
        if ($user === null || ! is_string($user->password) || ! Hash::check($password, $user->password)) {
            return ['ok' => false];
        }

        return $this->issueLoginResult($user);
    }

    /**
     * @return array{
     *     ok: bool,
     *     requires_2fa?: bool,
     *     challenge_token?: string,
     *     access_token?: string,
     *     refresh_token?: string,
     *     token_type?: string,
     *     expires_in?: int,
     *     user?: User
     * }
     */
    public function loginWithGoogle(string $googleId, string $email, string $name, ?string $avatar): array
    {
        $normalizedEmail = strtolower(trim($email));
        $user = $this->users->findByGoogleId($googleId) ?? $this->users->findByEmail($normalizedEmail);

        if ($user === null) {
            /** @var User $user */
            $user = $this->users->create([
                'name' => $name,
                'email' => $normalizedEmail,
                'google_id' => $googleId,
                'avatar' => $avatar,
                'email_verified_at' => now(),
            ]);
        } else {
            /** @var User $user */
            $user = $this->users->update($user->getKey(), [
                'google_id' => $googleId,
                'avatar' => $avatar ?? $user->avatar,
                'email_verified_at' => $user->email_verified_at ?? now(),
            ]);
        }

        return $this->issueLoginResult($user);
    }

    /**
     * @return array{ok: bool, access_token?: string, refresh_token?: string, token_type?: string, expires_in?: int, user?: User}
     */
    public function verifyTwoFactorChallenge(string $challengeToken, string $code): array
    {
        $claims = $this->jwt->verifyToken($challengeToken, '2fa_challenge');
        if ($claims === null || ! isset($claims['sub'])) {
            return ['ok' => false];
        }

        /** @var User|null $user */
        $user = $this->users->find((int) $claims['sub']);
        if ($user === null || ! $this->twoFactor->verifyCode($user, $code)) {
            return ['ok' => false];
        }

        return ['ok' => true, ...$this->issueTokenPair($user)];
    }

    /**
     * Rotate an incoming refresh token into a new access + refresh token pair.
     *
     * @return array{ok: bool, access_token?: string, refresh_token?: string, token_type?: string, expires_in?: int, user?: User}
     */
    public function refreshByToken(string $refreshToken): array
    {
        $claims = $this->jwt->verifyToken($refreshToken, 'refresh');
        if ($claims === null || ! isset($claims['sub'])) {
            return ['ok' => false];
        }

        /** @var User|null $user */
        $user = $this->users->find((int) $claims['sub']);
        if ($user === null) {
            return ['ok' => false];
        }

        $this->jwt->revokeToken($refreshToken, 'refresh');

        return ['ok' => true, ...$this->issueTokenPair($user)];
    }

    public function logout(?string $accessToken, ?string $refreshToken = null): void
    {
        if ($accessToken !== null && $accessToken !== '') {
            $this->jwt->revokeToken($accessToken, 'access');
        }
        if ($refreshToken !== null && $refreshToken !== '') {
            $this->jwt->revokeToken($refreshToken, 'refresh');
        }
    }

    /**
     * @return array{ok: bool, message?: string}
     */
    public function changePassword(User $user, ?string $currentPassword, string $newPassword): array
    {
        if (is_string($user->password) && $user->password !== '') {
            if ($currentPassword === null || $currentPassword === '' || ! Hash::check($currentPassword, $user->password)) {
                return ['ok' => false, 'message' => 'Current password is incorrect.'];
            }
        }

        $user->password = $newPassword;
        $user->save();
        $this->jwt->revokeAllUserTokens($user);

        return ['ok' => true];
    }

    /**
     * Merge and persist UI preferences (pinned tools, collapsed sidebar groups) for a user.
     *
     * @param  array<string, mixed>  $prefs
     */
    public function updateUiPreferences(User $user, array $prefs): User
    {
        $current = is_array($user->ui_preferences) ? $user->ui_preferences : [];
        $merged = array_merge($current, $prefs);

        /** @var User */
        return $this->users->update($user->getKey(), ['ui_preferences' => $merged]);
    }

    /**
     * @return array{access_token: string, refresh_token: string, token_type: string, expires_in: int, user: User}
     */
    private function issueTokenPair(User $user): array
    {
        $access = $this->jwt->issueToken($user, 'access');
        $refresh = $this->jwt->issueToken($user, 'refresh');

        return [
            'access_token' => $access['token'],
            'refresh_token' => $refresh['token'],
            'token_type' => 'Bearer',
            'expires_in' => $access['expires_in'],
            'user' => $user,
        ];
    }

    /**
     * @return array{
     *     ok: true,
     *     requires_2fa?: bool,
     *     challenge_token?: string,
     *     access_token?: string,
     *     refresh_token?: string,
     *     token_type?: string,
     *     expires_in?: int,
     *     user?: User
     * }
     */
    private function issueLoginResult(User $user): array
    {
        if ($this->twoFactor->isEnabledForUser($user)) {
            $challenge = $this->jwt->issueToken($user, '2fa_challenge');

            return [
                'ok' => true,
                'requires_2fa' => true,
                'challenge_token' => $challenge['token'],
            ];
        }

        return [
            'ok' => true,
            'requires_2fa' => false,
            ...$this->issueTokenPair($user),
        ];
    }
}
