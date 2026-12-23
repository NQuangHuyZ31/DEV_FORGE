<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Modules\Integrations\Models\AlertWebhook;
use Modules\Integrations\Repositories\Interfaces\OpsRepositoryInterface;
use RuntimeException;

class WebhookAlertService
{
    public const ALL_EVENTS = ['uptime', 'ssl', 'deploy', 'sentry'];

    public function __construct(
        private readonly OpsRepositoryInterface $opsRepo,
    ) {}

    /** @return list<array<string, mixed>> */
    public function list(User $user): array
    {
        return $this->opsRepo->listWebhooksForUser((int) $user->id)
            ->map(fn (AlertWebhook $w): array => $this->format($w))
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function save(User $user, array $payload): array
    {
        $channel = strtolower((string) ($payload['channel'] ?? ''));
        if (! in_array($channel, ['slack', 'discord', 'telegram'], true)) {
            throw new RuntimeException('Unsupported webhook channel.', 422);
        }

        $name = trim((string) ($payload['name'] ?? ''));
        $target = trim((string) ($payload['target'] ?? ''));
        $chatId = isset($payload['chat_id']) ? trim((string) $payload['chat_id']) : null;
        if ($name === '' || $target === '') {
            throw new RuntimeException('Name and webhook target/token are required.', 422);
        }
        if ($channel === 'telegram' && ($chatId === null || $chatId === '')) {
            throw new RuntimeException('Telegram chat_id is required.', 422);
        }
        if ($channel !== 'telegram') {
            OpsUrlGuard::assertSafeUrl($target, true);
        }

        $id = isset($payload['id']) && $payload['id'] ? (int) $payload['id'] : null;
        $record = $this->opsRepo->saveWebhookForUser((int) $user->id, $id, [
            'name' => mb_substr($name, 0, 120),
            'channel' => $channel,
            'encrypted_target' => Crypt::encryptString($target),
            'chat_id' => $chatId ? mb_substr($chatId, 0, 120) : null,
            'notify_on_down' => (bool) ($payload['notify_on_down'] ?? false),
            'events' => $this->sanitizeEvents($payload['events'] ?? null),
            'is_active' => (bool) ($payload['is_active'] ?? true),
        ]);

        return $this->format($record);
    }

    public function delete(User $user, int $id): void
    {
        if (! $this->opsRepo->deleteWebhookForUser((int) $user->id, $id)) {
            throw new RuntimeException('Webhook not found.', 404);
        }
    }

    /** @return array<string, mixed> */
    public function toggle(User $user, int $id, bool $enabled): array
    {
        $hook = $this->opsRepo->findWebhookForUser((int) $user->id, $id);
        if (! $hook) {
            throw new RuntimeException('Webhook not found.', 404);
        }
        $updated = $this->opsRepo->saveWebhookForUser((int) $user->id, $id, ['notify_on_down' => $enabled]);

        return $this->format($updated);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function updateConfig(User $user, int $id, array $payload): array
    {
        $hook = $this->opsRepo->findWebhookForUser((int) $user->id, $id);
        if (! $hook) {
            throw new RuntimeException('Webhook not found.', 404);
        }
        $attrs = ['events' => $this->sanitizeEvents($payload['events'] ?? null)];
        if (array_key_exists('notify_on_down', $payload)) {
            $attrs['notify_on_down'] = (bool) $payload['notify_on_down'];
        }
        $updated = $this->opsRepo->saveWebhookForUser((int) $user->id, $id, $attrs);

        return $this->format($updated);
    }

    /** @return array{ok: bool, status: int} */
    public function send(User $user, int $id, string $title, string $message): array
    {
        $hook = $this->opsRepo->findWebhookForUser((int) $user->id, $id);
        if (! $hook) {
            throw new RuntimeException('Webhook not found.', 404);
        }

        return $this->dispatch($hook, $title, $message);
    }

    public function notifyDown(User $user, string $monitorName, string $url, string $reason): void
    {
        $this->notifyEvent($user, "Downtime Alert: {$monitorName}", "URL: {$url}\nReason: {$reason}");
    }

    public function notifyEvent(User $user, string $title, string $message, ?string $category = null): void
    {
        foreach ($this->opsRepo->listActiveDownWebhooksForUser((int) $user->id) as $hook) {
            $allowed = is_array($hook->events) ? $hook->events : self::ALL_EVENTS;
            if ($category !== null && ! in_array(strtolower($category), $allowed, true)) {
                continue;
            }
            try {
                $this->dispatch($hook, $title, $message);
            } catch (\Throwable) {
                // Best-effort alert delivery
            }
        }
    }

    /** @return array{ok: bool, status: int} */
    private function dispatch(AlertWebhook $hook, string $title, string $message): array
    {
        $secret = Crypt::decryptString($hook->encrypted_target);
        $text = trim($title) !== '' ? "{$title}\n{$message}" : $message;

        if ($hook->channel === 'telegram') {
            $resp = Http::timeout(8)->post("https://api.telegram.org/bot{$secret}/sendMessage", [
                'chat_id' => $hook->chat_id,
                'text' => $text,
                'disable_web_page_preview' => true,
            ]);
        } else {
            OpsUrlGuard::assertSafeUrl($secret, true);
            $body = $hook->channel === 'discord'
                ? ['content' => "**{$title}**\n{$message}"]
                : ['text' => "*{$title}*\n{$message}"];
            $resp = Http::timeout(8)->post($secret, $body);
        }

        if (! $resp->successful()) {
            throw new RuntimeException('Webhook delivery failed with HTTP '.$resp->status().'.', 422);
        }

        return ['ok' => true, 'status' => $resp->status()];
    }

    /** @return array<string, mixed> */
    private function format(AlertWebhook $w): array
    {
        return [
            'id' => (int) $w->id,
            'name' => $w->name,
            'channel' => $w->channel,
            'chat_id' => $w->chat_id,
            'notify_on_down' => (bool) $w->notify_on_down,
            'events' => is_array($w->events) ? $w->events : self::ALL_EVENTS,
            'is_active' => (bool) $w->is_active,
        ];
    }

    /** @return list<string> */
    private function sanitizeEvents(mixed $raw): array
    {
        if (! is_array($raw)) {
            return self::ALL_EVENTS;
        }
        $filtered = array_values(array_unique(array_filter(
            array_map(static fn (mixed $v): string => strtolower(trim((string) $v)), $raw),
            static fn (string $v): bool => in_array($v, self::ALL_EVENTS, true),
        )));

        return $filtered;
    }
}
