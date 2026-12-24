<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

/**
 * Contract for AI provider drivers (Gemini, OpenAI, Anthropic, Groq, OpenRouter, Custom).
 */
interface AiDriverInterface
{
    public function provider(): string;

    public function label(): string;

    public function defaultModel(): string;

    /** @return list<string> */
    public function models(): array;

    /** @return list<string> */
    public function fetchModels(string $apiKey, ?string $baseUrl = null): array;

    public function requiresBaseUrl(): bool;

    /** @return array{ok: bool, latency_ms: int, model: string} */
    public function test(string $apiKey, string $model, ?string $baseUrl = null): array;

    /**
     * @param  array{temperature?: float, max_tokens?: int}  $options
     * @return array{content: string, model: string, latency_ms: int, tokens: int}
     */
    public function complete(string $apiKey, string $model, string $prompt, ?string $systemPrompt = null, ?string $baseUrl = null, array $options = []): array;

    /**
     * Stream completion deltas via callback.
     *
     * @param  array{temperature?: float, max_tokens?: int}  $options
     * @param  callable(string): void  $onDelta
     * @return array{content: string, model: string, latency_ms: int, tokens: int}
     */
    public function stream(string $apiKey, string $model, string $prompt, ?string $systemPrompt, ?string $baseUrl, array $options, callable $onDelta): array;
}
