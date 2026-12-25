<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Modules\Core\Events\SystemAlertTriggered;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;
use RuntimeException;

class SentryService
{
    public function __construct(
        private readonly IntegrationRepositoryInterface $integrations,
    ) {}

    /** @return array{connected: bool, org_slug: string|null, base_url: string|null, sdk_enabled: bool, frontend_dsn: string|null, webhook_url: string|null, last_webhook_at: string|null} */
    public function status(User $user): array
    {
        $conn = $this->integrations->findConnection((int) $user->id, 'sentry');
        if (! $conn) {
            return ['connected' => false, 'org_slug' => null, 'base_url' => null, 'sdk_enabled' => false, 'frontend_dsn' => null, 'webhook_url' => null, 'last_webhook_at' => null];
        }

        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        $webhookToken = isset($meta['webhook_token']) && is_string($meta['webhook_token']) && $meta['webhook_token'] !== ''
            ? $meta['webhook_token']
            : $this->persistNewWebhookToken($user, $conn->encrypted_token, $conn->account_username, $meta);

        return [
            'connected' => true,
            'org_slug' => (string) ($conn->account_username ?? $meta['org_slug'] ?? ''),
            'base_url' => (string) ($meta['base_url'] ?? 'https://sentry.io'),
            'sdk_enabled' => (bool) ($meta['sdk_enabled'] ?? false),
            'frontend_dsn' => isset($meta['frontend_dsn']) ? (string) $meta['frontend_dsn'] : null,
            'webhook_url' => $this->buildWebhookUrl($webhookToken),
            'last_webhook_at' => isset($meta['last_webhook_at']) && is_string($meta['last_webhook_at']) ? $meta['last_webhook_at'] : null,
        ];
    }

    /** @return array{connected: bool, org_slug: string, base_url: string, webhook_url: string} */
    public function connect(User $user, string $token, string $orgSlug, string $baseUrl = 'https://sentry.io'): array
    {
        $cleanToken = trim($token);
        $cleanOrg = trim($orgSlug);
        $cleanBase = rtrim(trim($baseUrl ?: 'https://sentry.io'), '/');
        if ($cleanToken === '' || $cleanOrg === '') {
            throw new RuntimeException('Sentry auth token and organization slug are required.', 422);
        }

        OpsUrlGuard::assertSafeUrl($cleanBase, true);
        $resp = $this->sentryHttp($cleanToken)->get("{$cleanBase}/api/0/organizations/{$cleanOrg}/projects/");
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to authenticate with Sentry (HTTP '.$resp->status().').', 422);
        }

        $existing = $this->integrations->findConnection((int) $user->id, 'sentry');
        $existingMeta = $existing && is_array($existing->metadata) ? $existing->metadata : [];
        $webhookToken = isset($existingMeta['webhook_token']) && is_string($existingMeta['webhook_token']) && $existingMeta['webhook_token'] !== ''
            ? $existingMeta['webhook_token']
            : bin2hex(random_bytes(24));

        $this->integrations->upsertConnection(
            (int) $user->id,
            'sentry',
            Crypt::encryptString($cleanToken),
            $cleanOrg,
            array_merge($existingMeta, ['org_slug' => $cleanOrg, 'base_url' => $cleanBase, 'webhook_token' => $webhookToken]),
        );

        return ['connected' => true, 'org_slug' => $cleanOrg, 'base_url' => $cleanBase, 'webhook_url' => $this->buildWebhookUrl($webhookToken)];
    }

    public function disconnect(User $user): void
    {
        $this->integrations->deleteConnection((int) $user->id, 'sentry');
    }

    /** @return list<array{id: string, slug: string, name: string, platform: string}> */
    public function projects(User $user): array
    {
        [$token, $org, $base] = $this->resolve($user);
        $resp = $this->sentryHttp($token)->get("{$base}/api/0/organizations/{$org}/projects/");
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to load Sentry projects.', 422);
        }

        $items = $resp->json();
        if (! is_array($items)) {
            return [];
        }

        return array_values(array_map(static fn (array $p): array => [
            'id' => (string) ($p['id'] ?? ''),
            'slug' => (string) ($p['slug'] ?? ''),
            'name' => (string) ($p['name'] ?? ''),
            'platform' => (string) ($p['platform'] ?? ''),
        ], $items));
    }

    /** @return list<array<string, mixed>> */
    public function issues(User $user, ?string $projectSlug = null, string $status = 'unresolved'): array
    {
        [$token, $org, $base] = $this->resolve($user);
        $query = ['query' => "is:{$status}", 'limit' => 25];
        $url = $projectSlug
            ? "{$base}/api/0/projects/{$org}/{$projectSlug}/issues/"
            : "{$base}/api/0/organizations/{$org}/issues/";

        $resp = $this->sentryHttp($token)->get($url, $query);
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to load Sentry issues.', 422);
        }

        $items = $resp->json();
        if (! is_array($items)) {
            return [];
        }

        return array_values(array_map(static fn (array $i): array => [
            'id' => (string) ($i['id'] ?? ''),
            'shortId' => (string) ($i['shortId'] ?? ''),
            'title' => (string) ($i['title'] ?? ''),
            'culprit' => (string) ($i['culprit'] ?? ''),
            'level' => (string) ($i['level'] ?? 'error'),
            'status' => (string) ($i['status'] ?? 'unresolved'),
            'count' => (string) ($i['count'] ?? '1'),
            'userCount' => (int) ($i['userCount'] ?? 0),
            'lastSeen' => (string) ($i['lastSeen'] ?? ''),
            'permalink' => (string) ($i['permalink'] ?? ''),
        ], $items));
    }

    /** @return array<string, mixed> */
    public function updateIssueStatus(User $user, string $issueId, string $status): array
    {
        if (! in_array($status, ['resolved', 'ignored', 'unresolved'], true)) {
            throw new RuntimeException('Invalid Sentry issue status.', 422);
        }
        [$token, $org, $base] = $this->resolve($user);
        $cleanId = rawurlencode(trim($issueId));
        $resp = $this->sentryHttp($token)->put("{$base}/api/0/organizations/{$org}/issues/{$cleanId}/", ['status' => $status]);
        if ($resp->status() === 404) {
            $resp = $this->sentryHttp($token)->put("{$base}/api/0/issues/{$cleanId}/", ['status' => $status]);
        }
        if (! $resp->successful()) {
            $detail = (string) ($resp->json('detail') ?? '');
            $hint = $resp->status() === 403 ? ' Ensure Auth Token has event:write scope.' : '';
            throw new RuntimeException("Failed to update Sentry issue (HTTP {$resp->status()}). {$detail}{$hint}", 422);
        }

        return ['id' => $issueId, 'status' => $status];
    }

    /** @return array{sdk_enabled: bool, frontend_dsn: string|null} */
    public function saveSdkConfig(User $user, ?string $dsn, bool $enabled): array
    {
        $conn = $this->integrations->findConnection((int) $user->id, 'sentry');
        if (! $conn) {
            throw new RuntimeException('Sentry is not connected.', 404);
        }
        $cleanDsn = $dsn !== null ? trim($dsn) : '';
        if ($cleanDsn !== '') {
            OpsUrlGuard::assertSafeUrl($cleanDsn, true);
        } elseif ($enabled) {
            throw new RuntimeException('Frontend DSN is required to enable error capture.', 422);
        }

        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        $meta['sdk_enabled'] = $enabled;
        $meta['frontend_dsn'] = $cleanDsn !== '' ? $cleanDsn : null;

        $this->integrations->upsertConnection(
            (int) $user->id,
            'sentry',
            $conn->encrypted_token,
            $conn->account_username,
            $meta,
        );

        return ['sdk_enabled' => $enabled, 'frontend_dsn' => $meta['frontend_dsn']];
    }

    /** @return list<array{id: string, name: string, dsn: string}> */
    public function projectKeys(User $user, string $projectSlug): array
    {
        $cleanSlug = trim($projectSlug);
        if ($cleanSlug === '' || preg_match('/^[a-zA-Z0-9._-]+$/', $cleanSlug) !== 1) {
            throw new RuntimeException('Invalid project slug.', 422);
        }
        [$token, $org, $base] = $this->resolve($user);
        $resp = $this->sentryHttp($token)->get("{$base}/api/0/projects/{$org}/{$cleanSlug}/keys/");
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to load Sentry project keys.', 422);
        }

        $items = $resp->json();
        if (! is_array($items)) {
            return [];
        }

        $out = [];
        foreach ($items as $k) {
            if (! is_array($k)) {
                continue;
            }
            $dsn = (string) ($k['dsn']['public'] ?? '');
            if ($dsn !== '') {
                $out[] = ['id' => (string) ($k['id'] ?? ''), 'name' => (string) ($k['name'] ?? 'Default'), 'dsn' => $dsn];
            }
        }

        return $out;
    }

    /** @return array{webhook_url: string} */
    public function rotateWebhookToken(User $user): array
    {
        $conn = $this->integrations->findConnection((int) $user->id, 'sentry');
        if (! $conn) {
            throw new RuntimeException('Sentry is not connected.', 404);
        }

        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        $newToken = $this->persistNewWebhookToken($user, $conn->encrypted_token, $conn->account_username, $meta);

        return ['webhook_url' => $this->buildWebhookUrl($newToken)];
    }

    /**
     * Handle incoming Sentry webhook notifications (Legacy Webhooks & Internal Integration Alerts).
     *
     * @param  array<string, mixed>  $payload
     * @return array{received: bool, dispatched: bool}
     */
    public function handleIncomingWebhook(string $token, array $payload, ?string $resourceHeader = null): array
    {
        $conn = $this->integrations->findSentryConnectionByWebhookToken($token);
        if (! $conn) {
            throw new RuntimeException('Invalid Sentry webhook token.', 401);
        }

        $user = $conn->user;
        if (! $user instanceof User) {
            throw new RuntimeException('Webhook owner not found.', 404);
        }

        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        $meta['last_webhook_at'] = now()->toIso8601String();
        $this->integrations->upsertConnection((int) $conn->user_id, 'sentry', $conn->encrypted_token, $conn->account_username, $meta);

        $action = strtolower((string) ($payload['action'] ?? ''));
        if ($resourceHeader === 'installation') {
            return ['received' => true, 'dispatched' => false];
        }
        if ($resourceHeader === 'issue' && $action !== '' && $action !== 'created') {
            return ['received' => true, 'dispatched' => false];
        }

        [$alertTitle, $alertBody] = $this->formatIncomingWebhookAlert($payload, $conn);
        SystemAlertTriggered::dispatch($user, 'sentry', $alertTitle, $alertBody);

        return ['received' => true, 'dispatched' => true];
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    private function persistNewWebhookToken(User $user, string $encryptedToken, ?string $username, array $meta): string
    {
        $token = bin2hex(random_bytes(24));
        $meta['webhook_token'] = $token;
        $this->integrations->upsertConnection((int) $user->id, 'sentry', $encryptedToken, $username, $meta);

        return $token;
    }

    private function buildWebhookUrl(string $token): string
    {
        $generated = url('/api/integrations/ops/sentry-webhook').'?token='.rawurlencode($token);
        $host = (string) parse_url($generated, PHP_URL_HOST);
        if ($host !== '' && ! in_array($host, ['localhost', '127.0.0.1'], true) && str_starts_with($generated, 'http://')) {
            return 'https://'.substr($generated, 7);
        }

        return $generated;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{0: string, 1: string}
     */
    private function formatIncomingWebhookAlert(array $payload, ?\Modules\Integrations\Models\UserIntegration $conn = null): array
    {
        $data = is_array($payload['data'] ?? null) ? $payload['data'] : [];
        $issue = is_array($data['issue'] ?? null) ? $data['issue'] : [];
        $error = is_array($data['error'] ?? null) ? $data['error'] : [];
        $event = is_array($data['event'] ?? null) ? $data['event'] : (is_array($payload['event'] ?? null) ? $payload['event'] : []);
        $metric = is_array($data['metric_alert'] ?? null) ? $data['metric_alert'] : [];
        $metaBlock = is_array($error['metadata'] ?? null)
            ? $error['metadata']
            : (is_array($event['metadata'] ?? null) ? $event['metadata'] : (is_array($issue['metadata'] ?? null) ? $issue['metadata'] : []));

        $projectRaw = $payload['project_name'] ?? $payload['project_slug'] ?? $payload['project'] ?? ($issue['project']['slug'] ?? $issue['project']['name'] ?? $error['project'] ?? null);
        $projectName = is_scalar($projectRaw) && (string) $projectRaw !== '' ? (string) $projectRaw : 'sentry';
        $level = strtoupper((string) ($issue['level'] ?? $error['level'] ?? $event['level'] ?? $payload['level'] ?? 'error'));
        $shortId = (string) ($issue['shortId'] ?? '');

        $metaTitle = trim(((string) ($metaBlock['type'] ?? '')).' '.((string) ($metaBlock['value'] ?? '')));
        $title = (string) ($issue['title'] ?? $error['title'] ?? $event['title'] ?? $metric['description_title'] ?? $payload['message'] ?? ($metaTitle !== '' ? $metaTitle : 'Sentry Alert'));
        $culprit = (string) ($issue['culprit'] ?? $error['culprit'] ?? $event['culprit'] ?? $payload['culprit'] ?? ($metaBlock['filename'] ?? ''));
        $rule = (string) ($data['triggered_rule'] ?? '');
        $env = (string) ($error['environment'] ?? $event['environment'] ?? '');
        $link = (string) ($issue['permalink'] ?? $issue['web_url'] ?? $error['web_url'] ?? $event['web_url'] ?? $metric['web_url'] ?? $payload['url'] ?? '');

        if ($link === '' && $conn !== null) {
            $meta = is_array($conn->metadata) ? $conn->metadata : [];
            $org = (string) ($conn->account_username ?? $meta['org_slug'] ?? '');
            $base = rtrim((string) ($meta['base_url'] ?? 'https://sentry.io'), '/');
            if ($org !== '') {
                $link = "{$base}/organizations/{$org}/issues/";
            }
        }

        $prefix = $shortId !== '' ? "[{$shortId}] " : '';
        $alertTitle = "Sentry {$level} ({$projectName}): {$prefix}{$title}";

        $lines = array_filter([
            $rule !== '' ? "Rule: {$rule}" : null,
            $culprit !== '' ? "Location: {$culprit}" : null,
            $env !== '' ? "Env: {$env}" : null,
            isset($metric['description_text']) && is_string($metric['description_text']) && $metric['description_text'] !== '' ? $metric['description_text'] : null,
            $link !== '' ? "Sentry: {$link}" : null,
        ]);

        return [mb_substr($alertTitle, 0, 200), implode("\n", $lines) ?: $title];
    }

    /** @return array{0: string, 1: string, 2: string} */
    private function resolve(User $user): array
    {
        $conn = $this->integrations->findConnection((int) $user->id, 'sentry');
        if (! $conn) {
            throw new RuntimeException('Sentry is not connected.', 404);
        }
        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        $org = (string) ($conn->account_username ?? $meta['org_slug'] ?? '');
        $base = (string) ($meta['base_url'] ?? 'https://sentry.io');
        OpsUrlGuard::assertSafeUrl($base, true);

        return [Crypt::decryptString($conn->encrypted_token), $org, $base];
    }

    private function sentryHttp(string $token): \Illuminate\Http\Client\PendingRequest
    {
        return Http::withToken($token)->withoutRedirecting()->timeout((int) config('integrations.http_timeout', 15));
    }
}
