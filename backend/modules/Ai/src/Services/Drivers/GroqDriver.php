<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class GroqDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'groq'; }

    public function label(): string { return (string) config('ai.providers.groq.label', 'Groq (Fast Inference)'); }

    public function defaultModel(): string { return (string) config('ai.providers.groq.default_model', 'llama-3.3-70b-versatile'); }

    public function models(): array { return array_values((array) config('ai.providers.groq.models', [])); }

    protected function defaultBaseUrl(): string { return (string) config('ai.providers.groq.base_url', 'https://api.groq.com/openai/v1'); }
}
