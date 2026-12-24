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

        $delayMs = max(0, min(5000, (int) ($endpoint->response_delay_ms ?? 0)));
        if ($delayMs > 0) {
            usleep($delayMs * 1000);
        }

        $response = response($endpoint->response_body ?? '', $endpoint->response_status)
            ->header('Content-Type', $endpoint->response_content_type ?: 'application/json');

        $protected = ['content-type', 'x-content-type-options', 'content-security-policy', 'set-cookie', 'transfer-encoding'];
        foreach (is_array($endpoint->response_headers) ? $endpoint->response_headers : [] as $k => $v) {
            $name = preg_replace('/[\r\n]/', '', trim((string) $k)) ?? '';
            if ($name !== '' && ! in_array(strtolower($name), $protected, true) && is_scalar($v)) {
                $response->header($name, preg_replace('/[\r\n]/', '', (string) $v) ?? '');
            }
        }

        return $response
            ->header('X-Content-Type-Options', 'nosniff')
            ->header('Content-Security-Policy', "default-src 'none'; sandbox");
    }
}
