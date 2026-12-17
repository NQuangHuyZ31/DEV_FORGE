<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Requests\ResourceIdRequest;
use Modules\Integrations\Http\Requests\ConnectIntegrationRequest;
use Modules\Integrations\Http\Requests\PinResourceRequest;
use Modules\Integrations\Services\IntegrationRegistryService;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class IntegrationController extends BaseController
{
    public function __construct(
        private readonly IntegrationRegistryService $registry,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function status(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user) => $this->respondSuccess(
                $this->registry->getStatusForUser($user, $request->query('provider') ? (string) $request->query('provider') : null),
                'Integrations status loaded',
            ),
        );
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function connect(ConnectIntegrationRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            try {
                $data = $this->registry->connectProvider(
                    $user,
                    (string) $request->validated('provider'),
                    (string) $request->validated('token'),
                );

                return $this->respondSuccess($data, 'Provider connected');
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [401, 403, 422], true) ? $e->getCode() : Response::HTTP_UNPROCESSABLE_ENTITY;

                return $this->respondError($e->getMessage(), [], $code);
            }
        });
    }

    #[RoutePolicy(methods: ['DELETE', 'POST'], middleware: ['auth:api'])]
    public function disconnect(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $provider = (string) $request->input('provider', 'github');
            $this->registry->disconnectProvider($user, $provider);

            return $this->respondSuccess(['provider' => $provider, 'connected' => false], 'Provider disconnected');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function pin(PinResourceRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $pinned = $this->registry->pinResource(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('resource_key'),
                $request->validated('label') ? (string) $request->validated('label') : null,
                (array) ($request->validated('metadata') ?? []),
            );

            return $this->respondSuccess($pinned, 'Resource pinned', Response::HTTP_CREATED);
        });
    }

    #[RoutePolicy(methods: ['DELETE', 'POST'], middleware: ['auth:api'])]
    public function unpin(ResourceIdRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $this->registry->unpinResource($user, (int) $request->validated('id'));

            return $this->respondSuccess(null, 'Resource unpinned');
        });
    }
}
