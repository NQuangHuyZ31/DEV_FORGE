<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class OpenAiDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'openai'; }

    public function label(): string { return (string) config('ai.providers.openai.label', 'OpenAI (ChatGPT)'); }

    public function defaultModel(): string { return (string) config('ai.providers.openai.default_model', 'gpt-4o-mini'); }

    public function models(): array { return array_values((array) config('ai.providers.openai.models', [])); }

    protected function defaultBaseUrl(): string { return (string) config('ai.providers.openai.base_url', 'https://api.openai.com/v1'); }
}
