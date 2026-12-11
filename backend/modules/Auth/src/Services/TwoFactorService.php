<?php

declare(strict_types=1);

namespace Modules\Auth\Services;

use App\Models\User;
use Illuminate\Support\Str;
use Modules\Auth\Repositories\Interfaces\AuthRepositoryInterface;
use PragmaRX\Google2FA\Google2FA;

/**
 * Manages TOTP two-factor authentication setup, verification, and env feature toggle.
 */
class TwoFactorService
{
    public function __construct(
        private readonly AuthRepositoryInterface $users,
        private readonly Google2FA $google2fa,
    ) {}

    public function isFeatureEnabled(): bool
    {
        return (bool) config('auth_module.two_factor_enabled', true);
    }

    public function isEnabledForUser(User $user): bool
    {
        return $this->isFeatureEnabled()
            && $user->two_factor_confirmed_at !== null
            && ! empty($user->two_factor_secret);
    }

    /**
     * Generate a new TOTP secret and otpauth QR URI for the user.
     *
     * @return array{secret: string, otpauth_url: string}
     */
    public function setup(User $user): array
    {
        $secret = $this->google2fa->generateSecretKey();
        $this->users->update($user->getKey(), [
            'two_factor_secret' => $secret,
            'two_factor_confirmed_at' => null,
            'two_factor_recovery_codes' => null,
        ]);

        $otpauthUrl = $this->google2fa->getQRCodeUrl(
            (string) config('app.name', 'DevForge'),
            $user->email,
            $secret,
        );

        return [
            'secret' => $secret,
            'otpauth_url' => $otpauthUrl,
        ];
    }

    /**
     * Confirm 2FA setup using a valid 6-digit TOTP code and issue recovery codes.
     *
     * @return array<int, string>|null
     */
    public function confirm(User $user, string $code): ?array
    {
        /** @var User|null $freshUser */
        $freshUser = $this->users->find($user->getKey());
        $secret = $freshUser?->two_factor_secret;
        if (! is_string($secret) || $secret === '') {
            return null;
        }

        if (! $this->google2fa->verifyKey($secret, trim($code), 2)) {
            return null;
        }

        $recoveryCodes = collect(range(1, 8))
            ->map(fn (): string => strtoupper(Str::random(4).'-'.Str::random(4)))
            ->all();

        $this->users->update($user->getKey(), [
            'two_factor_confirmed_at' => now(),
            'two_factor_recovery_codes' => $recoveryCodes,
        ]);

        return $recoveryCodes;
    }

    /**
     * Verify either a live TOTP code or a single-use recovery code.
     */
    public function verifyCode(User $user, string $code): bool
    {
        /** @var User|null $freshUser */
        $freshUser = $this->users->find($user->getKey());
        if ($freshUser === null) {
            return false;
        }

        $clean = trim($code);
        $secret = $freshUser->two_factor_secret;

        if (is_string($secret) && $secret !== '' && $this->google2fa->verifyKey($secret, $clean, 2)) {
            return true;
        }

        $recoveryCodes = $freshUser->two_factor_recovery_codes;
        if (is_array($recoveryCodes) && in_array(strtoupper($clean), $recoveryCodes, true)) {
            $remaining = array_values(array_filter(
                $recoveryCodes,
                fn (string $item): bool => $item !== strtoupper($clean),
            ));
            $this->users->update($user->getKey(), [
                'two_factor_recovery_codes' => $remaining,
            ]);

            return true;
        }

        return false;
    }

    public function disable(User $user, string $code): bool
    {
        if (! $this->verifyCode($user, $code)) {
            return false;
        }

        $this->users->update($user->getKey(), [
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ]);

        return true;
    }
}
