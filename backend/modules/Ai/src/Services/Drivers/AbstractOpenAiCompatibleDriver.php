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

        $timeout = (int) config('ai.fetch_models_timeout', 15);
        $resp = Http::withToken($apiKey)->withoutRedirecting()->timeout($timeout)->get("{$endpoint}/models");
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

        $messages = [];
        if ($systemPrompt !== null && trim($systemPrompt) !== '') {
            $messages[] = ['role' => 'system', 'content' => trim($systemPrompt)];
        }
        $messages[] = ['role' => 'user', 'content' => $prompt];

        $start = microtime(true);
        $timeout = (int) config('ai.http_timeout', 25);
        $resp = Http::withToken($apiKey)
            ->withoutRedirecting()
            ->timeout($timeout)
            ->post("{$endpoint}/chat/completions", [
                'model' => $model ?: $this->defaultModel(),
                'messages' => $messages,
                'temperature' => (float) ($options['temperature'] ?? 0.3),
                'max_tokens' => (int) ($options['max_tokens'] ?? 2048),
            ]);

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
}
