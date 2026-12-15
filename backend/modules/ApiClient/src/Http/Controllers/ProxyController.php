<?php

declare(strict_types=1);

namespace Modules\ApiClient\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Modules\ApiClient\Http\Requests\ProxyForwardRequest;
use Modules\ApiClient\Services\ProxyForwardService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class ProxyController extends BaseController
{
    public function __construct(
        private readonly ProxyForwardService $proxyService,
    ) {}

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:60,1'])]
    public function forward(ProxyForwardRequest $request): JsonResponse
    {
        $user = $request->user('api');
        if (! $user instanceof User) {
            return $this->respondError('Unauthenticated.', Response::HTTP_UNAUTHORIZED);
        }

        try {
            $result = $this->proxyService->forward($request->validated());

            return response()->json($result, Response::HTTP_OK);
        } catch (RuntimeException $e) {
            $status = in_array($e->getCode(), [403, 413, 422, 502], true)
                ? $e->getCode()
                : Response::HTTP_BAD_GATEWAY;

            return response()->json([
                'proxyError' => true,
                'message' => $e->getMessage(),
            ], $status);
        }
    }
}
