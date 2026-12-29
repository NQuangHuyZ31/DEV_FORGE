<?php

declare(strict_types=1);

namespace Modules\Auth\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Modules\Auth\Http\Requests\ChangePasswordRequest;
use Modules\Auth\Http\Requests\LoginRequest;
use Modules\Auth\Http\Requests\RefreshTokenRequest;
use Modules\Auth\Http\Requests\RegisterRequest;
use Modules\Auth\Http\Requests\UpdatePreferencesRequest;
use Modules\Auth\Resources\UserResource;
use Modules\Auth\Services\AuthService;
use Modules\Auth\Services\TwoFactorService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Services\TelemetryService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Handles registration, password login, session info, token refresh, and logout.
 */
class AuthController extends BaseController
{
    public function __construct(
        private readonly AuthService $authService,
        private readonly TwoFactorService $twoFactor,
        private readonly TelemetryService $telemetry,
    ) {}

    #[RoutePolicy(methods: ['GET'])]
    public function config(): JsonResponse
    {
        return $this->respondSuccess([
            'two_factor_enabled' => $this->twoFactor->isFeatureEnabled(),
            'google_oauth_enabled' => ! empty(config('services.google.client_id')),
        ], 'Auth configuration');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:10,1'])]
    public function register(RegisterRequest $request): JsonResponse
    {
        $result = $this->authService->register($request->validated());

        return $this->respondWithTokens($result, 'Registered successfully', Response::HTTP_CREATED);
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:10,1'])]
    public function login(LoginRequest $request): JsonResponse
    {
        $email = $request->string('email')->toString();
        $result = $this->authService->login(
            $email,
            $request->string('password')->toString(),
        );

        if (! $result['ok']) {
            $this->telemetry->recordAudit(null, 'auth.login_failed', 'auth', $request->ip(), [], $email);
            return $this->respondError('Invalid email or password.', Response::HTTP_UNAUTHORIZED);
        }

        if ($result['requires_2fa'] ?? false) {
            return $this->respondSuccess([
                'requires_2fa' => true,
                'challenge_token' => $result['challenge_token'],
            ], 'Two-factor authentication required');
        }

        $loggedInUser = $result['user'] ?? null;
        $this->telemetry->recordAudit($loggedInUser instanceof User ? $loggedInUser : null, 'auth.login', 'auth', $request->ip());

        return $this->respondWithTokens($result, 'Logged in successfully', Response::HTTP_OK, ['requires_2fa' => false]);
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function me(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user): JsonResponse => $this->respondSuccess(new UserResource($user), 'Authenticated user'),
        );
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:30,1'])]
    public function refresh(RefreshTokenRequest $request): JsonResponse
    {
        $result = $this->authService->refreshByToken($request->string('refresh_token')->toString());
        if (! $result['ok']) {
            return $this->respondError('Invalid or expired refresh token.', Response::HTTP_UNAUTHORIZED);
        }

        return $this->respondWithTokens($result, 'Token refreshed');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function logout(Request $request): JsonResponse
    {
        $refreshToken = $request->input('refresh_token');
        $this->authService->logout(
            $request->bearerToken(),
            is_string($refreshToken) ? $refreshToken : null,
        );
        Auth::forgetGuards();

        return $this->respondSuccess(null, 'Logged out successfully');
    }

    /**
     * @param  array<string, mixed>  $result
     * @param  array<string, mixed>  $extra
     */
    private function respondWithTokens(
        array $result,
        string $message,
        int $status = Response::HTTP_OK,
        array $extra = [],
    ): JsonResponse {
        return $this->respondSuccess([
            ...$extra,
            'access_token' => $result['access_token'],
            'refresh_token' => $result['refresh_token'],
            'token_type' => $result['token_type'],
            'expires_in' => $result['expires_in'],
            'user' => new UserResource($result['user']),
        ], $message, $status);
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $current = $request->validated('current_password');
            $result = $this->authService->changePassword(
                $user,
                is_string($current) ? $current : null,
                (string) $request->validated('password'),
            );

            if (! $result['ok']) {
                return $this->respondError($result['message'] ?? 'Unable to change password.', Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $this->telemetry->recordAudit($user, 'auth.password_changed', 'auth', $request->ip());

            return $this->respondSuccess(['user' => new UserResource($user->fresh() ?? $user)], 'Password updated successfully');
        });
    }

    #[RoutePolicy(methods: ['PUT', 'POST'], middleware: ['auth:api', 'throttle:60,1'])]
    public function preferences(UpdatePreferencesRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $updated = $this->authService->updateUiPreferences($user, $request->validated());

            return $this->respondSuccess(['user' => new UserResource($updated)], 'Preferences updated');
        });
    }
}
