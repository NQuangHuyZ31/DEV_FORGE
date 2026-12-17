<?php

declare(strict_types=1);

namespace Modules\Integrations\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api', 'throttle:60,1'])]
    public function repos(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, fn (User $user) => $this->handleGitHubCall(
            fn () => $this->respondSuccess($this->workspace->getUserRepos($user), 'Repositories loaded'),
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api', 'throttle:60,1'])]
    public function branches(GithubRepoRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, fn (User $user) => $this->handleGitHubCall(
            fn () => $this->respondSuccess(
                $this->workspace->getBranchesOverview(
                    $user,
                    (string) $request->validated('owner'),
                    (string) $request->validated('repo'),
                ),
                'Branches loaded',
            ),
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api', 'throttle:60,1'])]
    public function commits(GithubRepoRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, fn (User $user) => $this->handleGitHubCall(
            fn () => $this->respondSuccess(
                $this->workspace->getCommits(
                    $user,
                    (string) $request->validated('owner'),
                    (string) $request->validated('repo'),
                    (string) ($request->validated('branch') ?? 'main'),
                    (int) ($request->validated('per_page') ?? 25),
                    (int) ($request->validated('page') ?? 1),
                ),
                'Commits loaded',
            ),
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api', 'throttle:60,1'])]
    public function commit(GithubRepoRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $sha = (string) ($request->validated('sha') ?? '');
            if ($sha === '') {
                return $this->respondError('Commit SHA is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            return $this->handleGitHubCall(fn () => $this->respondSuccess(
                $this->workspace->getCommitDetail(
                    $user,
                    (string) $request->validated('owner'),
                    (string) $request->validated('repo'),
                    $sha,
                ),
                'Commit detail loaded',
            ));
        });
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api', 'throttle:60,1'])]
    public function pulls(GithubRepoRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, fn (User $user) => $this->handleGitHubCall(
            fn () => $this->respondSuccess(
                $this->workspace->getPullsAndActions(
                    $user,
                    (string) $request->validated('owner'),
                    (string) $request->validated('repo'),
                    (string) ($request->validated('state') ?? 'all'),
                    (int) ($request->validated('per_page') ?? 50),
                    (int) ($request->validated('page') ?? 1),
                ),
                'Pull requests and actions loaded',
            ),
        ));
    }

    private function handleGitHubCall(callable $fn): JsonResponse
    {
        try {
            return $fn();
        } catch (RuntimeException $e) {
            $code = $e->getCode();
            $status = ($code >= 400 && $code < 600) ? $code : Response::HTTP_BAD_GATEWAY;

            return $this->respondError($e->getMessage(), $status);
        }
    }
}
