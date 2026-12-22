<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Integrations\Http\Requests\DeployCreateProjectRequest;
use Modules\Integrations\Http\Requests\DeployDeleteEnvRequest;
use Modules\Integrations\Http\Requests\DeployDeleteRequest;
use Modules\Integrations\Http\Requests\DeployRedeployRequest;
use Modules\Integrations\Http\Requests\DeploySaveEnvRequest;
use Modules\Integrations\Http\Requests\DeployUpdateSettingsRequest;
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
        $target = $request->query('target');
        $status = $request->query('status');
        $filters = [
            'target' => is_string($target) && $target !== '' && $target !== 'all' ? strtolower(trim($target)) : null,
            'status' => is_string($status) && $status !== '' && $status !== 'all' ? strtolower(trim($status)) : null,
        ];

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->listDeployments(
                $user,
                (string) $request->query('provider', 'vercel'),
                (string) $request->query('project_id', ''),
                is_string($cursor) && $cursor !== '' ? $cursor : null,
                $filters,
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

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function settings(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->getProjectSettings(
                $user,
                (string) $request->query('provider', 'vercel'),
                (string) $request->query('project_id', ''),
            ),
            'Project settings loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function delete(DeployDeleteRequest $request): JsonResponse
    {
        /** @var list<string> $ids */
        $ids = array_values((array) $request->validated('deployment_ids'));

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->deleteDeployments(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('project_id'),
                $ids,
            ),
            'Deployments processed',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:10,1'])]
    public function createProject(DeployCreateProjectRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->createProjectAndDeploy(
                $user,
                (string) $request->validated('provider'),
                $request->validated(),
            ),
            'Project created and deploy triggered',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function updateSettings(DeployUpdateSettingsRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->updateProjectSettings(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('project_id'),
                $request->validated(),
            ),
            'Project settings updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function saveEnv(DeploySaveEnvRequest $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->saveEnvVar(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('project_id'),
                $request->validated(),
            ),
            'Environment variable saved',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function deleteEnv(DeployDeleteEnvRequest $request): JsonResponse
    {
        return $this->handle($request, function (User $user): JsonResponse {
            $this->deploy->deleteEnvVar(
                $user,
                (string) $request->validated('provider'),
                (string) $request->validated('project_id'),
                (string) $request->validated('env_id'),
            );

            return $this->respondSuccess(null, 'Environment variable deleted');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function usage(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->deploy->getUsage(
                $user,
                (string) $request->query('provider', 'vercel'),
            ),
            'Provider usage loaded',
        ));
    }

    private function handle(Request $request, callable $callback): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user): JsonResponse => $this->handleServiceException(
                fn (): JsonResponse => $callback($user),
                Response::HTTP_UNPROCESSABLE_ENTITY,
                [401, 403, 422],
            ),
        );
    }
}
