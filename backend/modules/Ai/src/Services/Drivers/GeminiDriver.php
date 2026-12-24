<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GeminiDriver implements AiDriverInterface
{
    public function provider(): string { return 'gemini'; }

    public function label(): string { return (string) config('ai.providers.gemini.label', 'Google Gemini'); }

    public function defaultModel(): string { return (string) config('ai.providers.gemini.default_model', 'gemini-3.5-flash-lite'); }

    public function models(): array { return array_values((array) config('ai.providers.gemini.models', [])); }

    public function requiresBaseUrl(): bool { return false; }

    public function fetchModels(string $apiKey, ?string $baseUrl = null): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta'), '/');
        $resp = Http::withHeaders(['x-goog-api-key' => $apiKey])
            ->withoutRedirecting()
            ->timeout((int) config('ai.fetch_models_timeout', 15))
            ->get("{$endpoint}/models", ['pageSize' => 100]);

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Gemini API error: {$err}", 422);
        }

        $items = $resp->json('models');
        if (! is_array($items)) {
            return $this->models();
        }

        $out = [];
        foreach ($items as $m) {
            if (! is_array($m)) {
                continue;
            }
            $methods = is_array($m['supportedGenerationMethods'] ?? null) ? $m['supportedGenerationMethods'] : [];
            if (! in_array('generateContent', $methods, true)) {
                continue;
            }
            $name = (string) ($m['name'] ?? '');
            $id = str_starts_with($name, 'models/') ? substr($name, 7) : $name;
            if ($id !== '' && str_contains($id, 'gemini')) {
                $out[] = $id;
            }
        }

        $unique = array_values(array_unique($out));

        return $unique !== [] ? array_reverse($unique) : $this->models();
    }

    public function test(string $apiKey, string $model, ?string $baseUrl = null): array
    {
        $res = $this->complete($apiKey, $model, 'Reply with OK only.', null, $baseUrl);

        return ['ok' => true, 'latency_ms' => $res['latency_ms'], 'model' => $res['model']];
    }

    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null, array $options = []): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta'), '/');
        $targetModel = $this->validateModel($model);
        $timeout = (int) config('ai.http_timeout', 45);
        $url = "{$endpoint}/models/{$targetModel}:generateContent";

        $start = microtime(true);
        $resp = $this->postGemini($url, $apiKey, $this->buildRequestBody($prompt, $systemPrompt, $options), $timeout, false);
        if (! $resp->successful() && $this->shouldRetryInlineSystem($resp->json('error.message'), $systemPrompt)) {
            $resp = $this->postGemini($url, $apiKey, $this->buildRequestBody($prompt, $systemPrompt, $options, true), $timeout, false);
        }

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Gemini API error: {$err}", 422);
        }

        $text = (string) ($resp->json('candidates.0.content.parts.0.text') ?? '');

        return [
            'content' => trim($text),
            'model' => $targetModel,
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => (int) ($resp->json('usageMetadata.totalTokenCount') ?? 0),
        ];
    }

    public function stream(string $apiKey, string $model, string $prompt, ?string $systemPrompt, ?string $baseUrl, array $options, callable $onDelta): array
    {
        $endpoint = rtrim($baseUrl ?: (string) config('ai.providers.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta'), '/');
        $targetModel = $this->validateModel($model);
        $timeout = (int) config('ai.stream_timeout', 90);
        $url = "{$endpoint}/models/{$targetModel}:streamGenerateContent?alt=sse";

        $start = microtime(true);
        $resp = $this->postGemini($url, $apiKey, $this->buildRequestBody($prompt, $systemPrompt, $options), $timeout, true);
        if (! $resp->successful() && $this->shouldRetryInlineSystem($resp->json('error.message'), $systemPrompt)) {
            $resp = $this->postGemini($url, $apiKey, $this->buildRequestBody($prompt, $systemPrompt, $options, true), $timeout, true);
        }

        if (! $resp->successful()) {
            $err = (string) ($resp->json('error.message') ?? "HTTP {$resp->status()}");
            throw new RuntimeException("Gemini API error: {$err}", 422);
        }

        $fullText = '';
        $tokens = 0;

        SseStreamReader::readJsonEvents($resp->toPsrResponse()->getBody(), function (array $ev) use (&$fullText, &$tokens, $onDelta): void {
            $chunk = $ev['candidates'][0]['content']['parts'][0]['text'] ?? null;
            if (is_string($chunk) && $chunk !== '') {
                $fullText .= $chunk;
                $onDelta($chunk);
            }
            if (isset($ev['usageMetadata']['totalTokenCount'])) {
                $tokens = (int) $ev['usageMetadata']['totalTokenCount'];
            }
        });

        return [
            'content' => trim($fullText),
            'model' => $targetModel,
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'tokens' => $tokens,
        ];
    }

    private function validateModel(string $model): string
    {
        $targetModel = trim($model ?: $this->defaultModel());
        if (preg_match('/^[A-Za-z0-9._-]+$/', $targetModel) !== 1 || str_contains($targetModel, '..')) {
            throw new RuntimeException('Invalid Gemini model identifier.', 422);
        }

        return $targetModel;
    }

    /**
     * @param  array{temperature?: float, max_tokens?: int}  $options
     * @return array<string, mixed>
     */
    private function buildRequestBody(string $prompt, ?string $systemPrompt, array $options, bool $inlineSystem = false): array
    {
        $cleanSys = $systemPrompt !== null ? trim($systemPrompt) : '';
        $text = $inlineSystem && $cleanSys !== '' ? "{$cleanSys}\n\n{$prompt}" : $prompt;
        $body = [
            'contents' => [['parts' => [['text' => $text]]]],
            'generationConfig' => [
                'temperature' => (float) ($options['temperature'] ?? 0.3),
                'maxOutputTokens' => (int) ($options['max_tokens'] ?? 2048),
            ],
        ];
        if (! $inlineSystem && $cleanSys !== '') {
            $body['systemInstruction'] = ['parts' => [['text' => $cleanSys]]];
        }

        return $body;
    }

    /** @param array<string, mixed> $body */
    private function postGemini(string $url, string $apiKey, array $body, int $timeout, bool $stream): \Illuminate\Http\Client\Response
    {
        $req = Http::withHeaders(['x-goog-api-key' => $apiKey])->withoutRedirecting()->timeout($timeout);
        if ($stream) {
            $req = $req->withOptions(['stream' => true]);
        }

        return $req->post($url, $body);
    }

    private function shouldRetryInlineSystem(mixed $errorMessage, ?string $systemPrompt): bool
    {
        return $systemPrompt !== null
            && trim($systemPrompt) !== ''
            && is_string($errorMessage)
            && str_contains(strtolower($errorMessage), 'developer instruction is not enabled');
    }
}
