<?php

declare(strict_types=1);

namespace Modules\Core\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Modules\Core\Services\MaintenanceService;
use Symfony\Component\HttpFoundation\Response;

/**
 * Returns HTTP 503 for non-essential API routes while website maintenance mode is active.
 */
class EnforceMaintenanceMode
{
    public function __construct(
        private readonly MaintenanceService $maintenance,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        if ($this->isExemptPath($request)) {
            return $next($request);
        }

        $settings = $this->maintenance->getCurrentSettings();
        if (! $settings['enabled']) {
            return $next($request);
        }

        if ($settings['allow_admin_bypass']) {
            $user = Auth::guard('api')->user();
            if ($user !== null && ($user->role ?? null) === 'admin') {
                return $next($request);
            }
        }

        return response()->json([
            'success' => false,
            'message' => $settings['title'] ?: 'Website is currently under maintenance.',
            'data' => $settings,
        ], Response::HTTP_SERVICE_UNAVAILABLE);
    }

    private function isExemptPath(Request $request): bool
    {
        return $request->is(
            'api/auth/*',
            'api/core/maintenance/*',
            'api/theme/*',
            'api/up',
        );
    }
}
