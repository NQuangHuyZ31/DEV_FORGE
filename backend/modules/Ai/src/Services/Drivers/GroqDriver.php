<?php

declare(strict_types=1);

namespace Modules\Ai\Services\Drivers;

class GroqDriver extends AbstractOpenAiCompatibleDriver
{
    public function provider(): string { return 'groq'; }

    public function label(): string { return 'Groq (Fast Inference)'; }

    public function defaultModel(): string { return 'llama-3.3-70b-versatile'; }

    public function models(): array { return ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b']; }

    protected function defaultBaseUrl(): string { return 'https://api.groq.com/openai/v1'; }
}
