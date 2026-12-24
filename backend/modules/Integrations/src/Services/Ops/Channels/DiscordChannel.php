<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

class DiscordChannel extends AbstractUrlWebhookChannel
{
    public function channel(): string
    {
        return 'discord';
    }

    protected function buildPayload(string $title, string $message): array
    {
        $content = trim($title) !== '' ? "**{$title}**\n{$message}" : $message;

        return ['content' => $content];
    }
}
