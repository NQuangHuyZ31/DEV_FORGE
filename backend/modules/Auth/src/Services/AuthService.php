<?php

declare(strict_types=1);

namespace Modules\Auth\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Modules\Auth\Repositories\Interfaces\AuthRepositoryInterface;

/**
 * Coordinates registration, password login, Google OAuth login, and JWT issuance.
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
     * @return array{access_token: string, token_type: string, expires_in: int, user: User}
     */
    public function register(array $data): array
    {
        /** @var User $user */
        $user = $this->users->create([
            'name' => $data['name'],
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
        ]);

        $issued = $this->jwt->issueToken($user, 'access');

        return [
            'access_token' => $issued['token'],
            'token_type' => 'Bearer',
            'expires_in' => $issued['expires_in'],
            'user' => $user,
        ];
    }

    /**
     * @return array{
     *     ok: bool,
     *     requires_2fa?: bool,
     *     challenge_token?: string,
     *     access_token?: string,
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
     * @return array{ok: bool, access_token?: string, token_type?: string, expires_in?: int, user?: User}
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

        $issued = $this->jwt->issueToken($user, 'access');

        return [
            'ok' => true,
            'access_token' => $issued['token'],
            'token_type' => 'Bearer',
            'expires_in' => $issued['expires_in'],
            'user' => $user,
        ];
    }

    /**
     * @return array{access_token: string, token_type: string, expires_in: int, user: User}
     */
    public function refresh(User $user, ?string $currentToken = null): array
    {
        if ($currentToken !== null) {
            $this->jwt->revokeToken($currentToken);
        }

        $issued = $this->jwt->issueToken($user, 'access');

        return [
            'access_token' => $issued['token'],
            'token_type' => 'Bearer',
            'expires_in' => $issued['expires_in'],
            'user' => $user,
        ];
    }

    public function logout(?string $token): void
    {
        if ($token !== null && $token !== '') {
            $this->jwt->revokeToken($token);
        }
    }

    /**
     * @return array{
     *     ok: true,
     *     requires_2fa?: bool,
     *     challenge_token?: string,
     *     access_token?: string,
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

        $issued = $this->jwt->issueToken($user, 'access');

        return [
            'ok' => true,
            'requires_2fa' => false,
            'access_token' => $issued['token'],
            'token_type' => 'Bearer',
            'expires_in' => $issued['expires_in'],
            'user' => $user,
        ];
    }
}
