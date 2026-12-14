<?php

declare(strict_types=1);

namespace Modules\Theme\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Theme\Http\Requests\UpdateThemeRequest;
use Modules\Theme\Services\ThemeService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Exposes public active theme retrieval and admin-only theme updates.
 */
class ThemeController extends BaseController
{
    public function __construct(
        private readonly ThemeService $themeService,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: [])]
    public function current(): JsonResponse
    {
        return $this->respondSuccess($this->themeService->getCurrentSettings(), 'Current website theme');
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function update(UpdateThemeRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        if ($user->role !== 'admin') {
            return $this->respondError('Only administrators can update the global website theme.', Response::HTTP_FORBIDDEN);
        }

        $updated = $this->themeService->updateSettings($user, $request->validated());

        return $this->respondSuccess($updated, 'Website theme updated');
    }
}
