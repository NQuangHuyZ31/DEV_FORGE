<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Modules\Core\Traits\ApiResponseTrait;
use RuntimeException;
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

    /**
     * Execute a service callback and map RuntimeException codes to JSON error responses.
     *
     * @param  callable(): JsonResponse  $callback
     * @param  list<int>  $allowedStatuses
     */
    protected function handleServiceException(
        callable $callback,
        int $defaultStatus = Response::HTTP_UNPROCESSABLE_ENTITY,
        array $allowedStatuses = [
            Response::HTTP_UNAUTHORIZED,
            Response::HTTP_FORBIDDEN,
            Response::HTTP_NOT_FOUND,
            Response::HTTP_UNPROCESSABLE_ENTITY,
            Response::HTTP_BAD_GATEWAY,
        ],
    ): JsonResponse {
        try {
            return $callback();
        } catch (RuntimeException $e) {
            $code = (int) $e->getCode();
            $status = in_array($code, $allowedStatuses, true) ? $code : $defaultStatus;

            return $this->respondError($e->getMessage(), $status);
        }
    }

    /**
     * Authenticate the API user and execute a service callback with standardized exception mapping.
     *
     * @param  callable(User): JsonResponse  $callback
     * @param  list<int>  $allowedStatuses
     */
    protected function handle(
        Request $request,
        callable $callback,
        array $allowedStatuses = [
            Response::HTTP_UNAUTHORIZED,
            Response::HTTP_FORBIDDEN,
            Response::HTTP_NOT_FOUND,
            Response::HTTP_UNPROCESSABLE_ENTITY,
        ],
    ): JsonResponse {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user): JsonResponse => $this->handleServiceException(
                fn (): JsonResponse => $callback($user),
                Response::HTTP_UNPROCESSABLE_ENTITY,
                $allowedStatuses,
            ),
        );
    }
}
