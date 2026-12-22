<?php

declare(strict_types=1);

namespace Modules\Database\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Database\Http\Requests\RunDbQueryRequest;
use Modules\Database\Http\Requests\SaveDbConnectionRequest;
use Modules\Database\Http\Requests\TestDbConnectionRequest;
use Modules\Database\Services\DatabaseService;
use Symfony\Component\HttpFoundation\Response;

class DatabaseController extends BaseController
{
    public function __construct(
        private readonly DatabaseService $db,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function connections(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->listConnections($user),
            'Database connections loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function save(SaveDbConnectionRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->saveConnection($user, $request->validated()),
            'Database connection saved',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function delete(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);

        return $this->handle($request, function (User $user) use ($id): JsonResponse {
            $this->db->deleteConnection($user, $id);

            return $this->respondSuccess(null, 'Database connection deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function test(TestDbConnectionRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->testConnection($user, $request->validated()),
            'Database connection verified',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function tables(Request $request): JsonResponse
    {
        $connectionId = (int) $request->query('connection_id', 0);

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->listTables($user, $connectionId),
            'Tables loaded',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function columns(Request $request): JsonResponse
    {
        $connectionId = (int) $request->query('connection_id', 0);
        $table = (string) $request->query('table', '');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->listColumns($user, $connectionId, $table),
            'Columns loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function query(RunDbQueryRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->db->executeQuery(
                $user,
                (int) $request->validated('connection_id'),
                (string) $request->validated('sql'),
                (bool) ($request->validated('allow_write') ?? false),
            ),
            'Query executed',
        ));
    }

    private function handle(Request $request, callable $callback): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user): JsonResponse => $this->handleServiceException(
                fn (): JsonResponse => $callback($user),
                Response::HTTP_UNPROCESSABLE_ENTITY,
                [401, 403, 404, 422],
            ),
        );
    }
}
