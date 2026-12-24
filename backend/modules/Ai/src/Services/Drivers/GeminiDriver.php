<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GeminiDriver implements AiDriverInterface
{
    public function provider(): string { return 'gemini'; }

    public function label(): string { return 'Google Gemini'; }

    public function defaultModel(): string { return 'gemini-3.5-flash-lite'; }

    public function models(): array { return ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-pro']; }

    public function requiresBaseUrl(): bool { return false; }

    public function fetchModels(string $apiKey, ?string $baseUrl = null): array
    {
        $resp = Http::withHeaders(['x-goog-api-key' => $apiKey])
            ->timeout(15)
            ->get('https://generativelanguage.googleapis.com/v1beta/models', ['pageSize' => 100]);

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
        $res = $this->complete($apiKey, $model, 'Reply with OK only.');

        return ['ok' => true, 'latency_ms' => $res['latency_ms'], 'model' => $res['model']];
    }

    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null, array $options = []): array
    {
        $targetModel = trim($model ?: $this->defaultModel());
        $body = [
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'temperature' => (float) ($options['temperature'] ?? 0.3),
                'maxOutputTokens' => (int) ($options['max_tokens'] ?? 2048),
            ],
        ];
        if ($systemPrompt !== null && trim($systemPrompt) !== '') {
            $body['systemInstruction'] = ['parts' => [['text' => trim($systemPrompt)]]];
        }

        $start = microtime(true);
        $resp = Http::withHeaders(['x-goog-api-key' => $apiKey])
            ->timeout(25)
            ->post("https://generativelanguage.googleapis.com/v1beta/models/{$targetModel}:generateContent", $body);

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
}
