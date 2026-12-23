<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Modules\Integrations\Models\AlertWebhook;
use RuntimeException;

class WebhookAlertService
{
    /** @return list<array<string, mixed>> */
    public function list(User $user): array
    {
        return AlertWebhook::query()
            ->where('user_id', (int) $user->id)
            ->orderByDesc('id')
            ->get()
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
        $record = $id
            ? AlertWebhook::query()->where('user_id', (int) $user->id)->findOrFail($id)
            : new AlertWebhook(['user_id' => (int) $user->id]);

        $record->fill([
            'name' => mb_substr($name, 0, 120),
            'channel' => $channel,
            'encrypted_target' => Crypt::encryptString($target),
            'chat_id' => $chatId ? mb_substr($chatId, 0, 120) : null,
            'notify_on_down' => (bool) ($payload['notify_on_down'] ?? false),
            'is_active' => (bool) ($payload['is_active'] ?? true),
        ]);
        $record->save();

        return $this->format($record);
    }

    public function delete(User $user, int $id): void
    {
        $deleted = AlertWebhook::query()->where('user_id', (int) $user->id)->where('id', $id)->delete();
        if ($deleted === 0) {
            throw new RuntimeException('Webhook not found.', 404);
        }
    }

    /** @return array{ok: bool, status: int} */
    public function send(User $user, int $id, string $title, string $message): array
    {
        /** @var AlertWebhook|null $hook */
        $hook = AlertWebhook::query()->where('user_id', (int) $user->id)->find($id);
        if (! $hook) {
            throw new RuntimeException('Webhook not found.', 404);
        }

        return $this->dispatch($hook, $title, $message);
    }

    public function notifyDown(User $user, string $monitorName, string $url, string $reason): void
    {
        $hooks = AlertWebhook::query()
            ->where('user_id', (int) $user->id)
            ->where('is_active', true)
            ->where('notify_on_down', true)
            ->get();

        foreach ($hooks as $hook) {
            try {
                $this->dispatch($hook, "Downtime Alert: {$monitorName}", "URL: {$url}\nReason: {$reason}");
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
            'is_active' => (bool) $w->is_active,
        ];
    }
}
