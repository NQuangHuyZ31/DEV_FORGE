<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

class HealthCheckTest extends TestCase
{
    public function test_api_health_endpoint_returns_standardized_success_response(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertOk()
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'status',
                    'app',
                    'env',
                ],
            ])
            ->assertJson([
                'success' => true,
                'message' => 'Service is healthy',
                'data' => [
                    'status' => 'ok',
                    'env' => 'testing',
                ],
            ]);
    }
}
