<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GeminiDriver implements AiDriverInterface
{
    public function provider(): string { return 'gemini'; }

    public function label(): string { return 'Google Gemini'; }

    public function defaultModel(): string { return 'gemini-2.5-flash'; }

    public function models(): array { return ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']; }

    public function requiresBaseUrl(): bool { return false; }

    public function test(string $apiKey, string $model, ?string $baseUrl = null): array
    {
        $res = $this->complete($apiKey, $model, 'Reply with OK only.');

        return ['ok' => true, 'latency_ms' => $res['latency_ms'], 'model' => $res['model']];
    }

    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null): array
    {
        $targetModel = trim($model ?: $this->defaultModel());
        $body = [
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => ['temperature' => 0.3],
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
        ];
    }
}
