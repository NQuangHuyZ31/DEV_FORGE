<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Integrations\Services\Ops\SentryService;
use Modules\Integrations\Services\Ops\UptimeService;
use Modules\Integrations\Services\Ops\WebhookAlertService;
use Symfony\Component\HttpFoundation\Response;

class OpsController extends BaseController
{
    public function __construct(
        private readonly UptimeService $uptime,
        private readonly SentryService $sentry,
        private readonly WebhookAlertService $webhooks,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function monitors(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->uptime->list($user), 'Uptime monitors loaded'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function saveMonitor(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->uptime->save($user, $request->all()), 'Monitor saved & checked'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function checkMonitor(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->uptime->check($user, $id), 'Monitor checked'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function deleteMonitor(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        return $this->handle($request, function (User $user) use ($id) {
            $this->uptime->delete($user, $id);
            return $this->respondSuccess(null, 'Monitor deleted', Response::HTTP_OK);
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function sentryStatus(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->sentry->status($user), 'Sentry status loaded'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function connectSentry(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->connect($user, (string) $request->input('token', ''), (string) $request->input('org_slug', ''), (string) $request->input('base_url', 'https://sentry.io')),
            'Sentry connected',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function disconnectSentry(Request $request): JsonResponse
    {
        return $this->handle($request, function (User $user) {
            $this->sentry->disconnect($user);
            return $this->respondSuccess(null, 'Sentry disconnected');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function sentryProjects(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->sentry->projects($user), 'Sentry projects loaded'));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function sentryIssues(Request $request): JsonResponse
    {
        $project = $request->query('project');
        $status = (string) $request->query('status', 'unresolved');
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->issues($user, is_string($project) && $project !== '' ? $project : null, $status),
            'Sentry issues loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function updateSentryIssue(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->updateIssueStatus($user, (string) $request->input('issue_id', ''), (string) $request->input('status', '')),
            'Sentry issue updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function notifySentry(Request $request): JsonResponse
    {
        $project = $request->input('project');
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            ['count' => $this->sentry->notifySummary($user, is_string($project) && $project !== '' ? $project : null)],
            'Sentry summary sent to webhooks',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function saveSentrySdk(Request $request): JsonResponse
    {
        $dsn = $request->input('frontend_dsn');
        $enabled = (bool) $request->input('sdk_enabled', false);
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->saveSdkConfig($user, is_string($dsn) ? $dsn : null, $enabled),
            'Sentry SDK configuration saved',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function sentryKeys(Request $request): JsonResponse
    {
        $project = (string) $request->query('project', '');
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->projectKeys($user, $project),
            'Sentry project keys loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function rotateSentryWebhook(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->sentry->rotateWebhookToken($user),
            'Sentry webhook URL rotated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:60,1'])]
    public function sentryWebhook(Request $request): JsonResponse
    {
        return $this->handleServiceException(function () use ($request): JsonResponse {
            $token = (string) ($request->query('token') ?? $request->input('token', ''));
            $resource = $request->header('Sentry-Hook-Resource');
            $result = $this->sentry->handleIncomingWebhook(
                $token,
                $request->all(),
                is_string($resource) ? $resource : null,
            );

            return $this->respondSuccess($result, 'Sentry webhook processed');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function webhooks(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->webhooks->list($user), 'Webhooks loaded'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function saveWebhook(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess($this->webhooks->save($user, $request->all()), 'Webhook saved'));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function deleteWebhook(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        return $this->handle($request, function (User $user) use ($id) {
            $this->webhooks->delete($user, $id);
            return $this->respondSuccess(null, 'Webhook deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function toggleWebhook(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        $enabled = (bool) $request->input('enabled', false);
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->toggle($user, $id, $enabled),
            'Webhook notification setting updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function updateWebhookConfig(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->updateConfig($user, $id, $request->all()),
            'Webhook event config updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function sendWebhook(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->webhooks->send($user, (int) $request->input('id', 0), (string) $request->input('title', ''), (string) $request->input('message', '')),
            'Alert sent',
        ));
    }
}
