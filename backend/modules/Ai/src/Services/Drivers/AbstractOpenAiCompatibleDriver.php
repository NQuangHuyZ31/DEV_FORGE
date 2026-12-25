<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Illuminate\Support\Facades\Http;
use Modules\Core\Support\SafeUrlValidator;
use RuntimeException;

/**
 * Shared implementation for OpenAI-compatible Chat Completions providers.
 */
abstract class AbstractOpenAiCompatibleDriver implements AiDriverInterface
{
    abstract protected function defaultBaseUrl(): string;

    public function requiresBaseUrl(): bool
    {
        return false;
    }

    public function fetchModels(string $apiKey, ?string $baseUrl = null): array
    {
        $endpoint = rtrim($baseUrl ?: $this->defaultBaseUrl(), '/');
        SafeUrlValidator::assertSafeUrl($endpoint, 422);

        $resp = $this->openAiHttp($apiKey, (int) config('ai.fetch_models_timeout', 25))->get("{$endpoint}/models");
        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Failed to fetch models: {$err}", 422);
        }

        $items = $resp->json('data');
        if (! is_array($items)) {
            return $this->models();
        }

        $ids = [];
        $ignored = (array) config('ai.ignored_model_keywords', []);
        foreach ($items as $item) {
            if (! is_array($item) || ! isset($item['id']) || ! is_string($item['id']) || $item['id'] === '') {
                continue;
            }
            $lower = strtolower($item['id']);
            $skip = false;
            foreach ($ignored as $word) {
                if (str_contains($lower, $word)) {
                    $skip = true;
                    break;
                }
            }
            if (! $skip) {
                $ids[] = $item['id'];
            }
        }

        $unique = array_values(array_unique($ids));
        sort($unique);

        return $unique !== [] ? $unique : $this->models();
    }

    public function test(string $apiKey, string $model, ?string $baseUrl = null): array
    {
        $res = $this->complete($apiKey, $model, 'Reply with OK only.', null, $baseUrl);

        return ['ok' => true, 'latency_ms' => $res['latency_ms'], 'model' => $res['model']];
    }

    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null, array $options = []): array
    {
        $endpoint = rtrim($baseUrl ?: $this->defaultBaseUrl(), '/');
        SafeUrlValidator::assertSafeUrl($endpoint, 422);

        $start = microtime(true);
        $resp = $this->openAiHttp($apiKey, (int) config('ai.http_timeout', 45))
            ->post("{$endpoint}/chat/completions", $this->buildChatPayload($model ?: $this->defaultModel(), $prompt, $systemPrompt, $options));

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("AI provider error: {$err}", 422);
        }

        $content = (string) ($resp->json('choices.0.message.content') ?? '');

        return [
            'content' => trim($content),
            'model' => (string) ($resp->json('model') ?? ($model ?: $this->defaultModel())),
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => (int) ($resp->json('usage.total_tokens') ?? 0),
        ];
    }

    public function stream(string $apiKey, string $model, string $prompt, ?string $systemPrompt, ?string $baseUrl, array $options, callable $onDelta): array
    {
        $endpoint = rtrim($baseUrl ?: $this->defaultBaseUrl(), '/');
        SafeUrlValidator::assertSafeUrl($endpoint, 422);

        $targetModel = $model ?: $this->defaultModel();
        $start = microtime(true);
        $resp = $this->openAiHttp($apiKey, (int) config('ai.stream_timeout', 90), true)
            ->post("{$endpoint}/chat/completions", $this->buildChatPayload($targetModel, $prompt, $systemPrompt, $options, true));

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("AI provider error: {$err}", 422);
        }

        $fullText = '';
        $resolvedModel = $targetModel;
        $tokens = 0;

        SseStreamReader::readJsonEvents($resp->toPsrResponse()->getBody(), function (array $ev) use (&$fullText, &$resolvedModel, &$tokens, $onDelta): void {
            if (isset($ev['model']) && is_string($ev['model'])) {
                $resolvedModel = $ev['model'];
            }
            $delta = $ev['choices'][0]['delta']['content'] ?? null;
            if (is_string($delta) && $delta !== '') {
                $fullText .= $delta;
                $onDelta($delta);
            }
            if (isset($ev['usage']['total_tokens'])) {
                $tokens = (int) $ev['usage']['total_tokens'];
            }
        });

        return [
            'content' => trim($fullText),
            'model' => $resolvedModel,
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => $tokens,
        ];
    }

    private function openAiHttp(string $apiKey, int $timeout, bool $stream = false): \Illuminate\Http\Client\PendingRequest
    {
        $req = Http::withToken($apiKey)->withoutRedirecting()->timeout($timeout);

        return $stream ? $req->withOptions(['stream' => true]) : $req;
    }

    /**
     * @param  array{temperature?: float, max_tokens?: int}  $options
     * @return array<string, mixed>
     */
    private function buildChatPayload(string $model, string $prompt, ?string $systemPrompt, array $options, bool $stream = false): array
    {
        $messages = [];
        if ($systemPrompt !== null && trim($systemPrompt) !== '') {
            $messages[] = ['role' => 'system', 'content' => trim($systemPrompt)];
        }
        $messages[] = ['role' => 'user', 'content' => $prompt];

        $payload = [
            'model' => $model,
            'messages' => $messages,
            'temperature' => (float) ($options['temperature'] ?? 0.3),
            'max_tokens' => (int) ($options['max_tokens'] ?? 2048),
        ];
        if ($stream) {
            $payload['stream'] = true;
        }

        return $payload;
    }
}
