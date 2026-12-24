<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class AnthropicDriver implements AiDriverInterface
{
    public function provider(): string { return 'anthropic'; }

    public function label(): string { return (string) config('ai.providers.anthropic.label', 'Anthropic Claude'); }

    public function defaultModel(): string { return (string) config('ai.providers.anthropic.default_model', 'claude-sonnet-4-20250514'); }

    public function models(): array { return array_values((array) config('ai.providers.anthropic.models', [])); }

    public function requiresBaseUrl(): bool { return false; }

    public function fetchModels(string $apiKey, ?string $baseUrl = null): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.anthropic.base_url', 'https://api.anthropic.com/v1'), '/');
        $resp = Http::withHeaders([
            'x-api-key' => $apiKey,
            'anthropic-version' => (string) config('ai.providers.anthropic.api_version', '2023-06-01'),
        ])->withoutRedirecting()->timeout((int) config('ai.fetch_models_timeout', 15))->get("{$endpoint}/models");

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Anthropic API error: {$err}", 422);
        }

        $items = $resp->json('data');
        if (! is_array($items)) {
            return $this->models();
        }

        $out = [];
        foreach ($items as $item) {
            if (is_array($item) && isset($item['id']) && is_string($item['id']) && $item['id'] !== '') {
                $out[] = $item['id'];
            }
        }

        return $out !== [] ? array_values(array_unique($out)) : $this->models();
    }

    public function test(string $apiKey, string $model, ?string $baseUrl = null): array
    {
        $res = $this->complete($apiKey, $model, 'Reply with OK only.', null, $baseUrl);

        return ['ok' => true, 'latency_ms' => $res['latency_ms'], 'model' => $res['model']];
    }

    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null, array $options = []): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.anthropic.base_url', 'https://api.anthropic.com/v1'), '/');
        $targetModel = trim($model ?: $this->defaultModel());
        $payload = [
            'model' => $targetModel,
            'max_tokens' => (int) ($options['max_tokens'] ?? 2048),
            'temperature' => (float) ($options['temperature'] ?? 0.3),
            'messages' => [['role' => 'user', 'content' => $prompt]],
        ];
        if ($systemPrompt !== null && trim($systemPrompt) !== '') {
            $payload['system'] = trim($systemPrompt);
        }

        $start = microtime(true);
        $resp = Http::withHeaders([
            'x-api-key' => $apiKey,
            'anthropic-version' => (string) config('ai.providers.anthropic.api_version', '2023-06-01'),
        ])->withoutRedirecting()->timeout((int) config('ai.http_timeout', 45))->post("{$endpoint}/messages", $payload);

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Anthropic API error: {$err}", 422);
        }

        $text = (string) ($resp->json('content.0.text') ?? '');
        $tokens = (int) ($resp->json('usage.input_tokens') ?? 0) + (int) ($resp->json('usage.output_tokens') ?? 0);

        return [
            'content' => trim($text),
            'model' => (string) ($resp->json('model') ?? $targetModel),
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => $tokens,
        ];
    }

    public function stream(string $apiKey, string $model, string $prompt, ?string $systemPrompt, ?string $baseUrl, array $options, callable $onDelta): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.anthropic.base_url', 'https://api.anthropic.com/v1'), '/');
        $targetModel = trim($model ?: $this->defaultModel());
        $payload = [
            'model' => $targetModel,
            'max_tokens' => (int) ($options['max_tokens'] ?? 2048),
            'temperature' => (float) ($options['temperature'] ?? 0.3),
            'messages' => [['role' => 'user', 'content' => $prompt]],
            'stream' => true,
        ];
        if ($systemPrompt !== null && trim($systemPrompt) !== '') {
            $payload['system'] = trim($systemPrompt);
        }

        $start = microtime(true);
        $resp = Http::withHeaders([
            'x-api-key' => $apiKey,
            'anthropic-version' => (string) config('ai.providers.anthropic.api_version', '2023-06-01'),
        ])->withOptions(['stream' => true])->withoutRedirecting()->timeout((int) config('ai.stream_timeout', 90))->post("{$endpoint}/messages", $payload);

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Anthropic API error: {$err}", 422);
        }

        $fullText = '';
        $resolvedModel = $targetModel;
        $tokens = 0;

        SseStreamReader::readJsonEvents($resp->toPsrResponse()->getBody(), function (array $ev) use (&$fullText, &$resolvedModel, &$tokens, $onDelta): void {
            if (($ev['type'] ?? '') === 'message_start' && isset($ev['message']['model']) && is_string($ev['message']['model'])) {
                $resolvedModel = $ev['message']['model'];
            }
            if (($ev['type'] ?? '') === 'content_block_delta') {
                $chunk = $ev['delta']['text'] ?? null;
                if (is_string($chunk) && $chunk !== '') {
                    $fullText .= $chunk;
                    $onDelta($chunk);
                }
            }
            if (($ev['type'] ?? '') === 'message_delta' && isset($ev['usage']['output_tokens'])) {
                $tokens += (int) $ev['usage']['output_tokens'];
            }
        });

        return [
            'content' => trim($fullText),
            'model' => $resolvedModel,
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => $tokens,
        ];
    }
}
