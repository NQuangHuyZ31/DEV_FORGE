<?php

declare(strict_types=1);

namespace Modules\Auth\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Auth\Http\Requests\TwoFactorCodeRequest;
use Modules\Auth\Http\Requests\TwoFactorVerifyRequest;
use Modules\Auth\Resources\UserResource;
use Modules\Auth\Services\AuthService;
use Modules\Auth\Services\TwoFactorService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Symfony\Component\HttpFoundation\Response;

/**
 * Manages env-toggleable TOTP two-factor authentication setup, verification, and disablement.
 */
class TwoFactorController extends BaseController
{
    public function __construct(
        private readonly TwoFactorService $twoFactor,
        private readonly AuthService $authService,
    ) {}

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:5,1'])]
    public function verifyChallenge(TwoFactorVerifyRequest $request): JsonResponse
    {
        if (! $this->twoFactor->isFeatureEnabled()) {
            return $this->respondError('Two-factor authentication is disabled by server configuration.', Response::HTTP_FORBIDDEN);
        }

        $result = $this->authService->verifyTwoFactorChallenge(
            $request->string('challenge_token')->toString(),
            $request->string('code')->toString(),
        );

        if (! $result['ok']) {
            return $this->respondError('Invalid or expired 2FA verification code.', Response::HTTP_UNAUTHORIZED);
        }

        return $this->respondSuccess([
            'access_token' => $result['access_token'],
            'refresh_token' => $result['refresh_token'],
            'token_type' => $result['token_type'],
            'expires_in' => $result['expires_in'],
            'user' => new UserResource($result['user']),
        ], 'Two-factor authentication verified');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function setup(Request $request): JsonResponse
    {
        if (! $this->twoFactor->isFeatureEnabled()) {
            return $this->respondError('Two-factor authentication is disabled by server configuration.', Response::HTTP_FORBIDDEN);
        }

        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $setup = $this->twoFactor->setup($user);

        return $this->respondSuccess($setup, 'Two-factor setup initialized');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:5,1'])]
    public function confirm(TwoFactorCodeRequest $request): JsonResponse
    {
        if (! $this->twoFactor->isFeatureEnabled()) {
            return $this->respondError('Two-factor authentication is disabled by server configuration.', Response::HTTP_FORBIDDEN);
        }

        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $recoveryCodes = $this->twoFactor->confirm($user, $request->string('code')->toString());

        if ($recoveryCodes === null) {
            return $this->respondError('Invalid verification code.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->respondSuccess([
            'recovery_codes' => $recoveryCodes,
        ], 'Two-factor authentication enabled');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:5,1'])]
    public function disable(TwoFactorCodeRequest $request): JsonResponse
    {
        if (! $this->twoFactor->isFeatureEnabled()) {
            return $this->respondError('Two-factor authentication is disabled by server configuration.', Response::HTTP_FORBIDDEN);
        }

        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        if (! $this->twoFactor->disable($user, $request->string('code')->toString())) {
            return $this->respondError('Invalid verification code.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->respondSuccess(null, 'Two-factor authentication disabled');
    }
}
