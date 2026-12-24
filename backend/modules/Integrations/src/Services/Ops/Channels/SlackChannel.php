<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

class SlackChannel extends AbstractUrlWebhookChannel
{
    public function channel(): string
    {
        return 'slack';
    }

    protected function buildPayload(string $title, string $message): array
    {
        $text = trim($title) !== '' ? "*{$title}*\n{$message}" : $message;

        return ['text' => $text];
    }
}
