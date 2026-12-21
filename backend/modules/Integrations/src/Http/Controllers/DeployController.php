<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Integrations\Http\Requests\DeployRedeployRequest;
use Modules\Integrations\Services\Deploy\DeployService;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Proxies project, deployment, log, redeploy, and env var requests for Vercel, Netlify, and Cloudflare Pages.
 */
class DeployController extends BaseController
{
    public function __construct(
        private readonly DeployService $deploy,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function projects(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->listProjects($user, (string) $request->query('provider', 'vercel')),
            'Deploy projects loaded',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function deployments(Request $request): JsonResponse
    {
        $cursor = $request->query('cursor');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->listDeployments(
                $user,
                (string) $request->query('provider', 'vercel'),
                (string) $request->query('project_id', ''),
                is_string($cursor) && $cursor !== '' ? $cursor : null,
            ),
            'Deployments loaded',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function logs(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->getDeploymentLogs(
                $user,
                (string) $request->query('provider', 'vercel'),
                (string) $request->query('project_id', ''),
                (string) $request->query('deployment_id', ''),
            ),
            'Deployment logs loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function redeploy(DeployRedeployRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->redeploy(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('project_id'),
                (string) $request->validated('deployment_id'),
            ),
            'Redeploy triggered',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function env(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->listEnvVars(
                $user,
                (string) $request->query('provider', 'vercel'),
                (string) $request->query('project_id', ''),
            ),
            'Environment variables loaded',
        ));
    }

    private function handle(Request $request, callable $callback): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($callback): JsonResponse {
            try {
                return $callback($user);
            } catch (RuntimeException $e) {
                $code = in_array($e->getCode(), [401, 403, 422], true) ? $e->getCode() : Response::HTTP_UNPROCESSABLE_ENTITY;

                return $this->respondError($e->getMessage(), $code);
            }
        });
    }
}
