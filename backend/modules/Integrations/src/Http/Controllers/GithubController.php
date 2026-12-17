<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Integrations\Http\Requests\GithubRepoRequest;
use Modules\Integrations\Services\Providers\GitHub\GitHubWorkspaceService;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class GithubController extends BaseController
{
    public function __construct(
        private readonly GitHubWorkspaceService $workspace,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['throttle:60,1'])]
    public function branches(GithubRepoRequest $request): JsonResponse
    {
        return $this->handleGitHubCall(function () use ($request): JsonResponse {
            $user = $this->resolveOptionalUser();
            $data = $this->workspace->getBranchesOverview(
                $user,
                (string) $request->validated('owner'),
                (string) $request->validated('repo'),
            );

            return $this->respondSuccess($data, 'Branches loaded');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['throttle:60,1'])]
    public function commits(GithubRepoRequest $request): JsonResponse
    {
        return $this->handleGitHubCall(function () use ($request): JsonResponse {
            $user = $this->resolveOptionalUser();
            $data = $this->workspace->getCommits(
                $user,
                (string) $request->validated('owner'),
                (string) $request->validated('repo'),
                (string) ($request->validated('branch') ?? 'main'),
                (int) ($request->validated('per_page') ?? 25),
            );

            return $this->respondSuccess($data, 'Commits loaded');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['throttle:60,1'])]
    public function commit(GithubRepoRequest $request): JsonResponse
    {
        return $this->handleGitHubCall(function () use ($request): JsonResponse {
            $sha = (string) ($request->validated('sha') ?? '');
            if ($sha === '') {
                return $this->respondError('Commit SHA is required.', [], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $user = $this->resolveOptionalUser();
            $data = $this->workspace->getCommitDetail(
                $user,
                (string) $request->validated('owner'),
                (string) $request->validated('repo'),
                $sha,
            );

            return $this->respondSuccess($data, 'Commit detail loaded');
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['throttle:60,1'])]
    public function pulls(GithubRepoRequest $request): JsonResponse
    {
        return $this->handleGitHubCall(function () use ($request): JsonResponse {
            $user = $this->resolveOptionalUser();
            $data = $this->workspace->getPullsAndActions(
                $user,
                (string) $request->validated('owner'),
                (string) $request->validated('repo'),
                (string) ($request->validated('state') ?? 'open'),
            );

            return $this->respondSuccess($data, 'Pull requests and actions loaded');
        });
    }

    private function resolveOptionalUser(): ?User
    {
        $user = auth('api')->user();

        return $user instanceof User ? $user : null;
    }

    private function handleGitHubCall(callable $fn): JsonResponse
    {
        try {
            return $fn();
        } catch (RuntimeException $e) {
            $code = $e->getCode();
            $status = ($code >= 400 && $code < 600) ? $code : Response::HTTP_BAD_GATEWAY;

            return $this->respondError($e->getMessage(), [], $status);
        }
    }
}
