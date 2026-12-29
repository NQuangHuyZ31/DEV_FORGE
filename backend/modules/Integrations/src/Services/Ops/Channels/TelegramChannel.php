<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TelegramChannel implements WebhookChannelInterface
{
    public function channel(): string
    {
        return 'telegram';
    }

    public function validate(string $target, ?string $chatId): void
    {
        if ($chatId === null || trim($chatId) === '') {
            throw new RuntimeException('Telegram chat_id is required.', 422);
        }
    }

    public function send(string $secret, ?string $chatId, string $title, string $message): Response
    {
        $text = trim($title) !== '' ? "{$title}\n{$message}" : $message;

        return Http::timeout(8)->withoutRedirecting()->post("https://api.telegram.org/bot{$secret}/sendMessage", [
            'chat_id' => $chatId,
            'text' => $text,
            'disable_web_page_preview' => true,
        ]);
    }
}
