<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use RuntimeException;

/**
 * Resolves AI provider drivers by provider key.
 */
class AiProviderManager
{
    /** @var array<string, AiDriverInterface> */
    private array $drivers;

    public function __construct(
        GeminiDriver $gemini,
        OpenAiDriver $openAi,
        AnthropicDriver $anthropic,
        GroqDriver $groq,
        OpenRouterDriver $openRouter,
        CustomAiDriver $custom,
    ) {
        $this->drivers = [
            $gemini->provider() => $gemini,
            $openAi->provider() => $openAi,
            $anthropic->provider() => $anthropic,
            $groq->provider() => $groq,
            $openRouter->provider() => $openRouter,
            $custom->provider() => $custom,
        ];
    }

    public function driver(string $provider): AiDriverInterface
    {
        $key = strtolower(trim($provider));
        if (! isset($this->drivers[$key])) {
            throw new RuntimeException("Unsupported AI provider: {$provider}.", 422);
        }

        return $this->drivers[$key];
    }

    /** @return list<array{provider: string, label: string, default_model: string, models: list<string>, requires_base_url: bool}> */
    public function catalog(): array
    {
        return array_values(array_map(static fn (AiDriverInterface $d): array => [
            'provider' => $d->provider(),
            'label' => $d->label(),
            'default_model' => $d->defaultModel(),
            'models' => $d->models(),
            'requires_base_url' => $d->requiresBaseUrl(),
        ], $this->drivers));
    }
}
