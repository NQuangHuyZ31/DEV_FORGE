<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class OpenRouterDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'openrouter'; }

    public function label(): string { return (string) config('ai.providers.openrouter.label', 'OpenRouter (Multi-Model)'); }

    public function defaultModel(): string { return (string) config('ai.providers.openrouter.default_model', 'deepseek/deepseek-chat-v3-0324:free'); }

    public function models(): array { return array_values((array) config('ai.providers.openrouter.models', [])); }

    protected function defaultBaseUrl(): string { return (string) config('ai.providers.openrouter.base_url', 'https://openrouter.ai/api/v1'); }
}
