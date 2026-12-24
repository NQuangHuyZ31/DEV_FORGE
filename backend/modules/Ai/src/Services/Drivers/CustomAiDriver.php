<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

use RuntimeException;

class CustomAiDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'custom'; }

    public function label(): string { return (string) config('ai.providers.custom.label', 'Custom (OpenAI-Compatible)'); }

    public function defaultModel(): string { return (string) config('ai.providers.custom.default_model', 'gpt-4o-mini'); }

    public function models(): array { return array_values((array) config('ai.providers.custom.models', [])); }

    public function requiresBaseUrl(): bool { return true; }

    protected function defaultBaseUrl(): string
    {
        throw new RuntimeException('Base URL is required for custom AI provider.', 422);
    }
}
