<?php

declare(strict_types=1);

namespace Modules\Auth\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Laravel\Socialite\Facades\Socialite;
use Modules\Auth\Services\AuthService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Throwable;

/**
 * Handles stateless Google OAuth2 redirect and callback.
 */
class GoogleAuthController extends BaseController
{
    public function __construct(
        private readonly AuthService $authService,
    ) {}

    #[RoutePolicy(methods: ['GET'])]
    public function redirect(): RedirectResponse
    {
        /** @var \Laravel\Socialite\Two\AbstractProvider $driver */
        $driver = Socialite::driver('google');

        return $driver->stateless()->redirect();
    }

    #[RoutePolicy(methods: ['GET'])]
    public function callback(): RedirectResponse
    {
        $frontendUrl = rtrim((string) config('auth_module.frontend_url', 'http://localhost:5173'), '/');

        try {
            /** @var \Laravel\Socialite\Two\AbstractProvider $driver */
            $driver = Socialite::driver('google');
            $googleUser = $driver->stateless()->user();

            $email = $googleUser->getEmail();
            if (! is_string($email) || $email === '') {
                return redirect()->away("{$frontendUrl}/auth/callback#error=".urlencode('Google account email is unavailable.'));
            }

            $result = $this->authService->loginWithGoogle(
                googleId: (string) $googleUser->getId(),
                email: $email,
                name: (string) ($googleUser->getName() ?: $email),
                avatar: $googleUser->getAvatar(),
            );

            if ($result['requires_2fa'] ?? false) {
                $query = http_build_query([
                    'requires_2fa' => '1',
                    'challenge_token' => $result['challenge_token'],
                ]);

                return redirect()->away("{$frontendUrl}/auth/callback#{$query}");
            }

            $query = http_build_query([
                'token' => $result['access_token'],
                'refresh_token' => $result['refresh_token'],
            ]);

            return redirect()->away("{$frontendUrl}/auth/callback#{$query}");
        } catch (Throwable) {
            return redirect()->away("{$frontendUrl}/auth/callback#error=".urlencode('Google authentication failed.'));
        }
    }
}
