<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class OpenAiDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'openai'; }

    public function label(): string { return 'OpenAI (ChatGPT)'; }

    public function defaultModel(): string { return 'gpt-4o-mini'; }

    public function models(): array { return ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini']; }

    protected function defaultBaseUrl(): string { return 'https://api.openai.com/v1'; }
}
