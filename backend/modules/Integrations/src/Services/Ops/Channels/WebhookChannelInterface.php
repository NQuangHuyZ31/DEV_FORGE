<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

use Illuminate\Http\Client\Response;

/**
 * Contract for outbound alert webhook channel drivers.
 */
interface WebhookChannelInterface
{
    public function channel(): string;

    public function validate(string $target, ?string $chatId): void;

    public function send(string $secret, ?string $chatId, string $title, string $message): Response;
}
