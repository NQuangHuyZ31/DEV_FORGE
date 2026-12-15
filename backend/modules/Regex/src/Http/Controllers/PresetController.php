<?php

declare(strict_types=1);

namespace Modules\Regex\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Http\Requests\ResourceIdRequest;
use Modules\Regex\Http\Requests\SaveRegexPresetRequest;
use Modules\Regex\Services\RegexPresetService;
use Symfony\Component\HttpFoundation\Response;

class PresetController extends BaseController
{
    public function __construct(
        private readonly RegexPresetService $service,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function index(Request $request): JsonResponse
    {
        return $this->withAuthenticatedUser(
            $request,
            fn (User $user) => $this->respondSuccess($this->service->listForUser($user), 'Regex presets loaded'),
        );
    }

    #[RoutePolicy(methods: ['POST', 'PUT'], middleware: ['auth:api'])]
    public function save(SaveRegexPresetRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            $saved = $this->service->savePreset($user, $request->validated());

            return $this->respondSuccess($saved, 'Regex preset saved');
        });
    }

    #[RoutePolicy(methods: ['POST', 'DELETE'], middleware: ['auth:api'])]
    public function delete(ResourceIdRequest $request): JsonResponse
    {
        return $this->withAuthenticatedUser($request, function (User $user) use ($request): JsonResponse {
            if (! $this->service->deletePreset($user, (int) $request->validated('id'))) {
                return $this->respondError('Preset not found.', Response::HTTP_NOT_FOUND);
            }

            return $this->respondSuccess(null, 'Regex preset deleted');
        });
    }
}
