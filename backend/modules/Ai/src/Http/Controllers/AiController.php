<?php

declare(strict_types=1);

namespace Modules\Ai\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Ai\Http\Requests\AiConnectionIdRequest;
use Modules\Ai\Http\Requests\CompleteAiPromptRequest;
use Modules\Ai\Http\Requests\FetchAiModelsRequest;
use Modules\Ai\Http\Requests\SaveAiConnectionRequest;
use Modules\Ai\Http\Requests\TestInlineAiRequest;
use Modules\Ai\Http\Requests\ToggleAiConnectionRequest;
use Modules\Ai\Services\AiService;
use Modules\Core\Attributes\RoutePolicy;
use Modules\Core\Http\Controllers\BaseController;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AiController extends BaseController
{
    public function __construct(
        private readonly AiService $ai,
    ) {}

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function providers(Request $request): JsonResponse
    {
        return $this->handle($request, fn () => $this->respondSuccess(
            $this->ai->catalog(),
            'AI providers loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function fetchModels(FetchAiModelsRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->fetchModels(
                $user,
                (string) $v['provider'],
                isset($v['api_key']) ? (string) $v['api_key'] : null,
                isset($v['connection_id']) ? (int) $v['connection_id'] : null,
                isset($v['base_url']) ? (string) $v['base_url'] : null,
            ),
            'AI models fetched',
        ));
    }

    #[RoutePolicy(methods: ['GET'], middleware: ['auth:api'])]
    public function list(Request $request): JsonResponse
    {
        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->list($user),
            'AI connections loaded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function save(SaveAiConnectionRequest $request): JsonResponse
    {
        $validated = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->save($user, $validated),
            'AI connection saved',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function test(AiConnectionIdRequest $request): JsonResponse
    {
        $id = (int) $request->validated('id');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->test($user, $id),
            'AI connection verified',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:15,1'])]
    public function testInline(TestInlineAiRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->testInline($user, $v),
            'AI credentials verified',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function toggle(ToggleAiConnectionRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->toggleActive($user, (int) $v['id'], (bool) $v['is_active']),
            'AI connection status updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function setDefault(AiConnectionIdRequest $request): JsonResponse
    {
        $id = (int) $request->validated('id');

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->setDefault($user, $id),
            'Default AI connection updated',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:20,1'])]
    public function delete(AiConnectionIdRequest $request): JsonResponse
    {
        $id = (int) $request->validated('id');

        return $this->handle($request, function (User $user) use ($id): JsonResponse {
            $this->ai->delete($user, $id);

            return $this->respondSuccess(null, 'AI connection deleted');
        });
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function complete(CompleteAiPromptRequest $request): JsonResponse
    {
        $v = $request->validated();

        return $this->handle($request, fn (User $user) => $this->respondSuccess(
            $this->ai->complete(
                $user,
                (string) $v['prompt'],
                isset($v['system_prompt']) ? (string) $v['system_prompt'] : null,
                isset($v['connection_id']) ? (int) $v['connection_id'] : null,
                isset($v['task_role']) ? (string) $v['task_role'] : null,
            ),
            'AI completion succeeded',
        ));
    }

    #[RoutePolicy(methods: ['POST'], middleware: ['auth:api', 'throttle:30,1'])]
    public function stream(CompleteAiPromptRequest $request): StreamedResponse
    {
        $v = $request->validated();
        /** @var User $user */
        $user = $request->user();

        return response()->stream(function () use ($user, $v): void {
            @ini_set('output_buffering', 'off');
            @ini_set('zlib.output_compression', '0');

            $emit = static function (string $event, array $payload): void {
                echo "event: {$event}\n";
                echo 'data: '.json_encode($payload, JSON_UNESCAPED_UNICODE)."\n\n";
                if (ob_get_level() > 0) {
                    @ob_flush();
                }
                flush();
            };

            try {
                $res = $this->ai->stream(
                    $user,
                    (string) $v['prompt'],
                    isset($v['system_prompt']) ? (string) $v['system_prompt'] : null,
                    isset($v['connection_id']) ? (int) $v['connection_id'] : null,
                    isset($v['task_role']) ? (string) $v['task_role'] : null,
                    static fn (string $chunk) => $emit('delta', ['text' => $chunk]),
                );
                $emit('done', [
                    'model' => $res['model'],
                    'provider' => $res['provider'],
                    'latency_ms' => $res['latency_ms'],
                    'fallback_used' => $res['fallback_used'],
                ]);
            } catch (\Throwable $e) {
                $emit('error', ['message' => $e->getMessage() ?: 'AI streaming failed.']);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
