<?php

declare(strict_types=1);

namespace Modules\Auth\Services;

use App\Models\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/**
 * Issues, verifies, and revokes HS256 JWT tokens using firebase/php-jwt.
 */
class JwtTokenService
{
    private const ALGO = 'HS256';

    private function secret(): string
    {
        $raw = trim((string) config('auth_module.jwt_secret', ''));
        if ($raw === '') {
            throw new RuntimeException('JWT_SECRET must be configured.');
        }

        if (str_starts_with($raw, 'base64:')) {
            $decoded = base64_decode(substr($raw, 7), true);
            if ($decoded !== false) {
                return $decoded;
            }
        }

        return $raw;
    }

    /**
     * Issue a signed JWT for API access, refresh, or a short-lived 2FA challenge.
     *
     * @return array{token: string, expires_in: int}
     */
    public function issueToken(User $user, string $purpose = 'access'): array
    {
        $ttlMinutes = match ($purpose) {
            '2fa_challenge' => (int) config('auth_module.two_factor_challenge_ttl', 5),
            'refresh' => (int) config('auth_module.jwt_refresh_ttl', 10080),
            default => (int) config('auth_module.jwt_ttl', 60),
        };

        $now = time();
        $exp = $now + ($ttlMinutes * 60);

        $payload = [
            'iss' => config('app.url'),
            'sub' => (string) $user->getKey(),
            'jti' => (string) Str::uuid(),
            'purpose' => $purpose,
            'iat' => $now,
            'exp' => $exp,
        ];

        return [
            'token' => JWT::encode($payload, $this->secret(), self::ALGO),
            'expires_in' => $ttlMinutes * 60,
        ];
    }

    /**
     * Decode and validate a JWT for the expected purpose, checking blacklist revocation.
     *
     * @return array<string, mixed>|null
     */
    public function verifyToken(string $token, string $expectedPurpose = 'access'): ?array
    {
        try {
            $decoded = (array) JWT::decode($token, new Key($this->secret(), self::ALGO));
            if (($decoded['purpose'] ?? null) !== $expectedPurpose) {
                return null;
            }

            $jti = (string) ($decoded['jti'] ?? '');
            if ($jti !== '' && Cache::has("jwt_blacklist:{$jti}")) {
                return null;
            }

            $sub = (string) ($decoded['sub'] ?? '');
            $revokedAt = $sub !== '' ? Cache::get("jwt_user_revoked_at:{$sub}") : null;
            if ($revokedAt !== null && (int) ($decoded['iat'] ?? 0) <= (int) $revokedAt) {
                return null;
            }

            return $decoded;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Blacklist a token until its natural expiration timestamp.
     */
    public function revokeToken(string $token, string $expectedPurpose = 'access'): void
    {
        $decoded = $this->verifyToken($token, $expectedPurpose);
        if ($decoded === null) {
            return;
        }

        $jti = (string) ($decoded['jti'] ?? '');
        $exp = (int) ($decoded['exp'] ?? 0);
        $ttl = max(1, $exp - time());

        if ($jti !== '') {
            Cache::put("jwt_blacklist:{$jti}", true, $ttl);
        }
    }

    /**
     * Invalidate all tokens issued at or before the current second for a user.
     */
    public function revokeAllUserTokens(User $user): void
    {
        $ttl = max(60, (int) config('auth_module.jwt_refresh_ttl', 10080) * 60);
        Cache::put("jwt_user_revoked_at:{$user->getKey()}", time(), $ttl);
    }
}
