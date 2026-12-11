<?php

declare(strict_types=1);

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\JsonResponse;

/**
 * Health check endpoint for verifying backend API availability.
 */
class HealthController extends BaseController
{
    /**
     * Return basic service health metadata.
     */
    public function __invoke(): JsonResponse
    {
        return $this->respondSuccess([
            'status' => 'ok',
            'app' => config('app.name'),
            'env' => config('app.env'),
        ], 'Service is healthy');
    }
}
