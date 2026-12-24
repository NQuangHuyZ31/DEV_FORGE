<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops\Channels;

use RuntimeException;

/**
 * Resolves outbound webhook channel drivers by channel key.
 */
class WebhookChannelManager
{
    /** @var array<string, WebhookChannelInterface> */
    private array $drivers;

    public function __construct(
        TelegramChannel $telegram,
        DiscordChannel $discord,
        SlackChannel $slack,
    ) {
        $this->drivers = [
            $telegram->channel() => $telegram,
            $discord->channel() => $discord,
            $slack->channel() => $slack,
        ];
    }

    public function driver(string $channel): WebhookChannelInterface
    {
        $key = strtolower(trim($channel));
        if (! isset($this->drivers[$key])) {
            throw new RuntimeException('Unsupported webhook channel.', 422);
        }

        return $this->drivers[$key];
    }
}
