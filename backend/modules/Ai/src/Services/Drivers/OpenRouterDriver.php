<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class OpenRouterDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'openrouter'; }

    public function label(): string { return 'OpenRouter (Multi-Model)'; }

    public function defaultModel(): string { return 'deepseek/deepseek-chat-v3-0324:free'; }

    public function models(): array { return ['deepseek/deepseek-chat-v3-0324:free', 'google/gemini-2.5-flash', 'anthropic/claude-sonnet-4']; }

    protected function defaultBaseUrl(): string { return 'https://openrouter.ai/api/v1'; }
}
