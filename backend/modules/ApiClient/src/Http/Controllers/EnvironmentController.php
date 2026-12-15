<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\ApiClient\Http\Requests\IdActionRequest;
use Modules\ApiClient\Http\Requests\SaveEnvironmentRequest;
use Modules\ApiClient\Services\ApiEnvironmentService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Symfony\Component\HttpFoundation\Response;

class EnvironmentController extends BaseController
{
    public function __construct(
        private readonly ApiEnvironmentService $service,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function index(Request $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        return $this->respondSuccess($this->service->listForUser($user), 'Environments loaded');
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function save(SaveEnvironmentRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        return $this->respondSuccess($this->service->save($user, $request->validated()), 'Environment saved');
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function activate(IdActionRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        $env = $this->service->activate($user, (int) $request->validated('id'));
        if ($env === null) {
            return $this->respondError('Environment not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->respondSuccess($env, 'Environment activated');
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function delete(IdActionRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        if (! $this->service->delete($user, (int) $request->validated('id'))) {
            return $this->respondError('Environment not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->respondSuccess(null, 'Environment deleted');
    }
}
