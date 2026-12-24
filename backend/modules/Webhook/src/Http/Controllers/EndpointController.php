<?php

declare(strict_types=1);

namespace Modules\Webhook\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Webhook\Http\Requests\CreateEndpointRequest;
use Modules\Webhook\Http\Requests\DeleteRequestActionRequest;
use Modules\Webhook\Http\Requests\EndpointActionRequest;
use Modules\Webhook\Http\Requests\ReplayWebhookRequest;
use Modules\Webhook\Http\Requests\SendOutboundWebhookRequest;
use Modules\Webhook\Http\Requests\UpdateMockResponseRequest;
use Modules\Webhook\Services\WebhookService;

class EndpointController extends BaseController
{
    public function __construct(
        private readonly WebhookService $webhooks,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function list(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->listEndpoints($user),
            'Webhook endpoints loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function create(CreateEndpointRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->createEndpoint($user, (string) $request->validated('name')),
            'Webhook endpoint created',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function updateMock(UpdateMockResponseRequest $request): JsonResponse
    {
        $validated = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->updateMockResponse($user, (int) $validated['endpoint_id'], $validated),
            'Mock response updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function rotate(EndpointActionRequest $request): JsonResponse
    {
        $id = (int) $request->validated('endpoint_id');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->rotateToken($user, $id),
            'Webhook URL rotated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function delete(EndpointActionRequest $request): JsonResponse
    {
        $id = (int) $request->validated('endpoint_id');

        return $this->handle($request, function (User $user) use ($id): JsonResponse {
            $this->webhooks->deleteEndpoint($user, $id);

            return $this->respondSuccess(null, 'Webhook endpoint deleted');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function requests(Request $request): JsonResponse
    {
        $endpointId = (int) $request->query('endpoint_id', 0);
        $limit = (int) $request->query('limit', 50);

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->listRequests($user, $endpointId, $limit),
            'Webhook requests loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function clear(EndpointActionRequest $request): JsonResponse
    {
        $id = (int) $request->validated('endpoint_id');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            ['deleted' => $this->webhooks->clearRequests($user, $id)],
            'Webhook requests cleared',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function replay(ReplayWebhookRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->replayRequest($user, (int) $v['endpoint_id'], (int) $v['request_id'], (string) $v['target_url']),
            'Webhook request replayed',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function deleteRequest(DeleteRequestActionRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, function (User $user) use ($v): JsonResponse {
            $this->webhooks->deleteRequest($user, (int) $v['endpoint_id'], (int) $v['request_id']);

            return $this->respondSuccess(null, 'Webhook request deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function sendOutbound(SendOutboundWebhookRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn () => $this->respondSuccess(
            $this->webhooks->sendOutbound(
                (string) $v['url'],
                (string) $v['method'],
                is_array($v['headers'] ?? null) ? $v['headers'] : [],
                (string) ($v['body'] ?? ''),
            ),
            'Outbound webhook sent',
        ));
    }
}
