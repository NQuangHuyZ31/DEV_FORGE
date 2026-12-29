<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Requests\AdminReplyTicketRequest;
use Modules\Core\Services\AdminService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Admin-only endpoints for telemetry overview, feedback moderation, audit logs, and users.
 */
class AdminController extends BaseController
{
    public function __construct(
        private readonly AdminService $admin,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function overview(Request $request): JsonResponse
    {
        return $this->withAdmin($request, fn (): JsonResponse => $this->respondSuccess(
            $this->admin->overview(),
            'Admin overview loaded',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function tickets(Request $request): JsonResponse
    {
        $status = is_string($request->query('status')) ? $request->query('status') : null;
        $type = is_string($request->query('type')) ? $request->query('type') : null;

        return $this->withAdmin($request, fn (): JsonResponse => $this->respondSuccess(
            $this->admin->listTickets($status, $type),
            'Feedback tickets loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api'])]
    public function replyTicket(AdminReplyTicketRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->withAdmin($request, fn (User $admin): JsonResponse => $this->handleServiceException(
            fn (): JsonResponse => $this->respondSuccess(
                $this->admin->replyTicket(
                    $admin,
                    (int) $v['id'],
                    (string) $v['status'],
                    isset($v['admin_reply']) ? (string) $v['admin_reply'] : null,
                    $request->ip(),
                ),
                'Feedback ticket updated',
            ),
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function auditLogs(Request $request): JsonResponse
    {
        $action = is_string($request->query('action')) ? $request->query('action') : null;

        return $this->withAdmin($request, fn (): JsonResponse => $this->respondSuccess(
            $this->admin->listAuditLogs($action),
            'Audit logs loaded',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function users(Request $request): JsonResponse
    {
        $q = is_string($request->query('q')) ? $request->query('q') : null;

        return $this->withAdmin($request, fn (): JsonResponse => $this->respondSuccess(
            $this->admin->listUsers($q),
            'Users loaded',
        ));
    }

    /**
     * @param  callable(User): JsonResponse  $callback
     */
    private function withAdmin(Request $request, callable $callback): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($callback): JsonResponse {
            if (($user->role ?? 'user') !== 'admin') {
                return $this->respondError('Administrator access is required.', Response::HTTP_FORBIDDEN);
            }

            return $callback($user);
        });
    }
}
