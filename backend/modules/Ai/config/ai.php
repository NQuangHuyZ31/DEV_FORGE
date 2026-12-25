<?php

declare(strict_types=1);

return [
    'http_timeout' => (int) env('AI_HTTP_TIMEOUT', 45),
    'stream_timeout' => (int) env('AI_STREAM_TIMEOUT', 90),
    'fetch_models_timeout' => (int) env('AI_FETCH_MODELS_TIMEOUT', 25),
    'max_connections_per_user' => (int) env('AI_MAX_CONNECTIONS', 15),
    'task_roles' => ['general', 'fast', 'coding'],

    'ignored_model_keywords' => [
        'whisper', 'tts', 'dall-e', 'embedding', 'moderation',
        'realtime', 'transcribe', 'sora', 'babbage', 'davinci',
    ],

    'providers' => [
        'gemini' => [
            'label' => 'Google Gemini',
            'base_url' => rtrim((string) env('AI_GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'), '/'),
            'default_model' => (string) env('AI_GEMINI_DEFAULT_MODEL', 'gemini-3.5-flash-lite'),
            'models' => ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-pro'],
        ],
        'openai' => [
            'label' => 'OpenAI (ChatGPT)',
            'base_url' => rtrim((string) env('AI_OPENAI_BASE_URL', 'https://api.openai.com/v1'), '/'),
            'default_model' => (string) env('AI_OPENAI_DEFAULT_MODEL', 'gpt-4o-mini'),
            'models' => ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini'],
        ],
        'anthropic' => [
            'label' => 'Anthropic Claude',
            'base_url' => rtrim((string) env('AI_ANTHROPIC_BASE_URL', 'https://api.anthropic.com/v1'), '/'),
            'api_version' => (string) env('AI_ANTHROPIC_VERSION', '2023-06-01'),
            'default_model' => (string) env('AI_ANTHROPIC_DEFAULT_MODEL', 'claude-sonnet-4-20250514'),
            'models' => ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
        ],
        'groq' => [
            'label' => 'Groq (Fast Inference)',
            'base_url' => rtrim((string) env('AI_GROQ_BASE_URL', 'https://api.groq.com/openai/v1'), '/'),
            'default_model' => (string) env('AI_GROQ_DEFAULT_MODEL', 'llama-3.3-70b-versatile'),
            'models' => ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b'],
        ],
        'openrouter' => [
            'label' => 'OpenRouter (Multi-Model)',
            'base_url' => rtrim((string) env('AI_OPENROUTER_BASE_URL', 'https://openrouter.ai/api/v1'), '/'),
            'default_model' => (string) env('AI_OPENROUTER_DEFAULT_MODEL', 'deepseek/deepseek-chat-v3-0324:free'),
            'models' => ['deepseek/deepseek-chat-v3-0324:free', 'google/gemini-2.5-flash', 'anthropic/claude-sonnet-4'],
        ],
        'custom' => [
            'label' => 'Custom (OpenAI-Compatible)',
            'default_model' => (string) env('AI_CUSTOM_DEFAULT_MODEL', 'gpt-4o-mini'),
            'models' => [],
        ],
    ],
];
