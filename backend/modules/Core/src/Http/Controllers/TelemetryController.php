<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Requests\TrackTelemetryBatchRequest;
use Modules\Core\Http\Requests\TrackToolUsageRequest;
use Modules\Core\Services\TelemetryService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Receives lightweight first-party telemetry events (single & batched).
 */
class TelemetryController extends BaseController
{
    public function __construct(
        private readonly TelemetryService $telemetry,
    ) {}

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:60,1'])]
    public function track(TrackToolUsageRequest $request): JsonResponse
    {
        $user = Auth::guard('api')->user();
        $validated = $request->validated();

        $this->telemetry->recordToolUsage(
            $user instanceof User ? $user : null,
            (string) $validated['tool_id'],
            (string) $validated['path'],
        );

        return $this->respondSuccess(['recorded' => true], 'Telemetry recorded', Response::HTTP_ACCEPTED);
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['throttle:60,1'])]
    public function batch(TrackTelemetryBatchRequest $request): JsonResponse
    {
        $user = Auth::guard('api')->user();
        $count = $this->telemetry->recordBatch(
            $user instanceof User ? $user : null,
            (array) $request->validated('events'),
        );

        return $this->respondSuccess(['recorded' => $count], 'Telemetry batch recorded', Response::HTTP_ACCEPTED);
    }
}
