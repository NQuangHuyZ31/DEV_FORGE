<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Modules\Integrations\Services\Ops\OpsUrlGuard;

/**
 * Shared base for HTTPS-webhook-based alert channels (Discord, Slack, etc.).
 */
abstract class AbstractUrlWebhookChannel implements WebhookChannelInterface
{
    public function validate(string $target, ?string $chatId): void
    {
        OpsUrlGuard::assertSafeUrl($target, true);
    }

    public function send(string $secret, ?string $chatId, string $title, string $message): Response
    {
        OpsUrlGuard::assertSafeUrl($secret, true);

        return Http::timeout(8)->withoutRedirecting()->post($secret, $this->buildPayload($title, $message));
    }

    /** @return array<string, mixed> */
    abstract protected function buildPayload(string $title, string $message): array;
}
