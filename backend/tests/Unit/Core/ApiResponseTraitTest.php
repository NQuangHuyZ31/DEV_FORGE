<?php

declare(strict_types=1);

namespace Tests\Unit\Core;

use Illuminate\Pagination\LengthAwarePaginator;
use Modules\Core\Http\Controllers\BaseController;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class ApiResponseTraitTest extends TestCase
{
    private function makeController(): object
    {
        return new class extends BaseController
        {
            public function ok(mixed $data = null, string $message = 'Success', array $meta = []): mixed
            {
                return $this->respondSuccess($data, $message, Response::HTTP_OK, $meta);
            }

            public function fail(string $message = 'Error', int $status = Response::HTTP_BAD_REQUEST, mixed $errors = null): mixed
            {
                return $this->respondError($message, $status, $errors);
            }

            public function paginated(LengthAwarePaginator $paginator): mixed
            {
                return $this->respondPaginated($paginator);
            }
        };
    }

    public function test_respond_success_returns_expected_envelope(): void
    {
        $response = $this->makeController()->ok(['id' => 1], 'Created', ['version' => 'v1']);

        $this->assertSame(Response::HTTP_OK, $response->getStatusCode());
        $this->assertSame([
            'success' => true,
            'message' => 'Created',
            'data' => ['id' => 1],
            'meta' => ['version' => 'v1'],
        ], $response->getData(true));
    }

    public function test_respond_error_returns_expected_envelope(): void
    {
        $response = $this->makeController()->fail(
            'Validation failed',
            Response::HTTP_UNPROCESSABLE_ENTITY,
            ['email' => ['The email field is required.']],
        );

        $this->assertSame(Response::HTTP_UNPROCESSABLE_ENTITY, $response->getStatusCode());
        $this->assertSame([
            'success' => false,
            'message' => 'Validation failed',
            'errors' => ['email' => ['The email field is required.']],
        ], $response->getData(true));
    }

    public function test_respond_paginated_includes_pagination_meta(): void
    {
        $paginator = new LengthAwarePaginator(
            items: [['id' => 1], ['id' => 2]],
            total: 10,
            perPage: 2,
            currentPage: 1,
        );

        $response = $this->makeController()->paginated($paginator);

        $this->assertSame(Response::HTTP_OK, $response->getStatusCode());
        $this->assertSame([
            'success' => true,
            'message' => 'Success',
            'data' => [['id' => 1], ['id' => 2]],
            'meta' => [
                'current_page' => 1,
                'last_page' => 5,
                'per_page' => 2,
                'total' => 10,
            ],
        ], $response->getData(true));
    }
}
