<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Modules\Core\Traits\ApiResponseTrait;
use Symfony\Component\HttpFoundation\Response;

/**
 * Base controller extended by all DevForge module controllers.
 */
abstract class BaseController extends Controller
{
    use ApiResponseTrait;

    /**
     * Resolve the authenticated API user or return a standardized 401 JSON response.
     *
     * @param  callable(User): JsonResponse  $callback
     */
    protected function withAuthenticatedUser(Request $request, callable $callback): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        return $callback($user);
    }
}
