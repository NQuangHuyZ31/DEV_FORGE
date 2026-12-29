<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Requests\UpdateMaintenanceRequest;
use Modules\Core\Services\MaintenanceService;
use Modules\Core\Services\TelemetryService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Exposes public maintenance state retrieval and admin-only updates.
 */
class MaintenanceController extends BaseController
{
    public function __construct(
        private readonly MaintenanceService $maintenance,
        private readonly TelemetryService $telemetry,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: [])]
    public function current(): JsonResponse
    {
        return $this->respondSuccess($this->maintenance->getCurrentSettings(), 'Current maintenance state');
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function update(UpdateMaintenanceRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            if ($user->role !== 'admin') {
                return $this->respondError('Only administrators can update website maintenance mode.', Response::HTTP_FORBIDDEN);
            }

            $updated = $this->maintenance->updateSettings($user, $request->validated());
            $this->telemetry->recordAudit($user, 'maintenance.updated', 'maintenance', $request->ip(), [
                'enabled' => $updated['enabled'],
            ]);

            return $this->respondSuccess(
                $updated,
                'Website maintenance settings updated',
            );
        });
    }
}
