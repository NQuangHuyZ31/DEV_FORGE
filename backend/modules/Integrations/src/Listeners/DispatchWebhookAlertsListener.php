<?php

declare(strict_types=1);

namespace Modules\Integrations\Listeners;

use Modules\Core\Events\SystemAlertTriggered;
use Modules\Integrations\Services\Ops\WebhookAlertService;

/**
 * Centralized dispatcher routing SystemAlertTriggered events to user webhooks (Slack/Discord/Telegram).
 */
class DispatchWebhookAlertsListener
{
    public function __construct(
        private readonly WebhookAlertService $webhooks,
    ) {}

    public function handle(SystemAlertTriggered $event): void
    {
        $prefix = '['.strtoupper($event->category).'] ';
        $this->webhooks->notifyEvent($event->user, $prefix.$event->title, $event->message, $event->category);
    }
}
