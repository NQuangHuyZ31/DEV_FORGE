<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Modules\Core\Events\SystemAlertTriggered;
use Modules\Integrations\Models\UptimeMonitor;
use Modules\Integrations\Repositories\Interfaces\OpsRepositoryInterface;
use RuntimeException;
use Throwable;

class UptimeService
{
    public function __construct(
        private readonly OpsRepositoryInterface $opsRepo,
    ) {}

    /** @return list<array<string, mixed>> */
    public function list(User $user): array
    {
        return $this->opsRepo->listMonitorsForUser((int) $user->id)
            ->map(fn (UptimeMonitor $m): array => $this->format($m))
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function save(User $user, array $payload): array
    {
        $name = trim((string) ($payload['name'] ?? ''));
        $rawUrl = trim((string) ($payload['url'] ?? ''));
        if ($name === '' || $rawUrl === '') {
            throw new RuntimeException('Monitor name and URL are required.', 422);
        }
        $checked = OpsUrlGuard::assertSafeUrl($rawUrl, false);
        $monitor = $this->opsRepo->createMonitorForUser((int) $user->id, mb_substr($name, 0, 120), mb_substr($checked['url'], 0, 500));

        return $this->check($user, (int) $monitor->id);
    }

    public function delete(User $user, int $id): void
    {
        if (! $this->opsRepo->deleteMonitorForUser((int) $user->id, $id)) {
            throw new RuntimeException('Monitor not found.', 404);
        }
    }

    /** @return array<string, mixed> */
    public function check(User $user, int $id): array
    {
        $monitor = $this->opsRepo->findMonitorForUser((int) $user->id, $id);
        if (! $monitor) {
            throw new RuntimeException('Monitor not found.', 404);
        }

        $safe = OpsUrlGuard::assertSafeUrl($monitor->url, false);
        $wasDown = $monitor->is_up === false;
        $start = microtime(true);
        $statusCode = null;
        $isUp = false;
        $error = null;

        try {
            $resp = Http::timeout(8)->withoutRedirecting()->get($safe['url']);
            $statusCode = $resp->status();
            $isUp = $statusCode >= 200 && $statusCode < 400;
            if (! $isUp) {
                $error = "HTTP {$statusCode}";
            }
        } catch (Throwable $e) {
            $error = mb_substr($e->getMessage(), 0, 220);
        }

        $latencyMs = (int) round((microtime(true) - $start) * 1000);
        $sslExpiresAt = $safe['scheme'] === 'https' ? $this->fetchSslExpiry($safe['host'], $safe['port']) : null;

        $updated = $this->opsRepo->updateMonitor($monitor, [
            'last_status_code' => $statusCode,
            'last_latency_ms' => $latencyMs,
            'ssl_expires_at' => $sslExpiresAt,
            'is_up' => $isUp,
            'last_error' => $error,
            'last_checked_at' => Carbon::now(),
        ]);

        if (! $isUp) {
            SystemAlertTriggered::dispatch($user, 'uptime', "Downtime Alert: {$monitor->name}", "URL: {$monitor->url}\nReason: ".($error ?? 'Unreachable'));
        } elseif ($wasDown) {
            SystemAlertTriggered::dispatch($user, 'uptime', "Recovered: {$monitor->name}", "URL: {$monitor->url}\nHTTP {$statusCode} · {$latencyMs}ms");
        }

        if ($sslExpiresAt !== null && Carbon::now()->diffInDays($sslExpiresAt, false) <= 14) {
            $daysLeft = (int) max(0, Carbon::now()->diffInDays($sslExpiresAt, false));
            SystemAlertTriggered::dispatch($user, 'ssl', "SSL Expiring Soon: {$monitor->name}", "URL: {$monitor->url}\nExpires in {$daysLeft} day(s) ({$sslExpiresAt->toDateString()})");
        }

        return $this->format($updated);
    }

    private function fetchSslExpiry(string $host, int $port): ?Carbon
    {
        try {
            $ctx = stream_context_create(['ssl' => ['capture_peer_cert' => true, 'verify_peer' => false, 'verify_peer_name' => false]]);
            $client = @stream_socket_client("ssl://{$host}:{$port}", $errno, $errstr, 5, STREAM_CLIENT_CONNECT, $ctx);
            if (! is_resource($client)) {
                return null;
            }
            $params = stream_context_get_params($client);
            fclose($client);
            $cert = $params['options']['ssl']['peer_certificate'] ?? null;
            if (! $cert) {
                return null;
            }
            $parsed = openssl_x509_parse($cert);
            $validTo = $parsed['validTo_time_t'] ?? null;
            return is_int($validTo) ? Carbon::createFromTimestamp($validTo) : null;
        } catch (Throwable) {
            return null;
        }
    }

    /** @return array<string, mixed> */
    private function format(UptimeMonitor $m): array
    {
        return [
            'id' => (int) $m->id,
            'name' => $m->name,
            'url' => $m->url,
            'last_status_code' => $m->last_status_code,
            'last_latency_ms' => $m->last_latency_ms,
            'ssl_expires_at' => $m->ssl_expires_at?->toIso8601String(),
            'is_up' => $m->is_up,
            'last_error' => $m->last_error,
            'last_checked_at' => $m->last_checked_at?->toIso8601String(),
        ];
    }
}
