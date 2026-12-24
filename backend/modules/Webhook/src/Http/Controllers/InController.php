<?php

declare(strict_types=1);

namespace Modules\Webhook\Http\Controllers;

use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Webhook\Services\WebhookService;
use Symfony\Component\HttpFoundation\Response;

class InController extends BaseController
{
    public function __construct(
        private readonly WebhookService $webhooks,
    ) {}

    #[RoutePolicy(methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'], middleware: ['throttle:60,1'])]
    public function hook(Request $request, string $token): Response
    {
        $endpoint = $this->webhooks->captureIncoming($request, $token);
        if (! $endpoint) {
            return $this->respondError('Webhook endpoint not found or inactive.', Response::HTTP_NOT_FOUND);
        }

        return response($endpoint->response_body ?? '', $endpoint->response_status)
            ->header('Content-Type', $endpoint->response_content_type ?: 'application/json')
            ->header('X-Content-Type-Options', 'nosniff')
            ->header('Content-Security-Policy', "default-src 'none'; sandbox");
    }
}
