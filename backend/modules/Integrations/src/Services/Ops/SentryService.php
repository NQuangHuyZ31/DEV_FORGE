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

    /** @return array{connected: bool, org_slug: string|null, base_url: string|null, sdk_enabled: bool, frontend_dsn: string|null} */
    public function status(User $user): array
    {
        $conn = $this->integrations->findConnection((int) $user->id, 'sentry');
        if (! $conn) {
            return ['connected' => false, 'org_slug' => null, 'base_url' => null, 'sdk_enabled' => false, 'frontend_dsn' => null];
        }

        $meta = is_array($conn->metadata) ? $conn->metadata : [];
        return [
            'connected' => true,
            'org_slug' => (string) ($conn->account_username ?? $meta['org_slug'] ?? ''),
            'base_url' => (string) ($meta['base_url'] ?? 'https://sentry.io'),
            'sdk_enabled' => (bool) ($meta['sdk_enabled'] ?? false),
            'frontend_dsn' => isset($meta['frontend_dsn']) ? (string) $meta['frontend_dsn'] : null,
        ];
    }

    /** @return array{connected: bool, org_slug: string, base_url: string} */
    public function connect(User $user, string $token, string $orgSlug, string $baseUrl = 'https://sentry.io'): array
    {
        $cleanToken = trim($token);
        $cleanOrg = trim($orgSlug);
        $cleanBase = rtrim(trim($baseUrl ?: 'https://sentry.io'), '/');
        if ($cleanToken === '' || $cleanOrg === '') {
            throw new RuntimeException('Sentry auth token and organization slug are required.', 422);
        }

        OpsUrlGuard::assertSafeUrl($cleanBase, true);
        $resp = Http::withToken($cleanToken)->timeout(10)->get("{$cleanBase}/api/0/organizations/{$cleanOrg}/projects/");
        if (! $resp->successful()) {
            throw new RuntimeException('Failed to authenticate with Sentry (HTTP '.$resp->status().').', 422);
        }

        $this->integrations->upsertConnection(
            (int) $user->id,
            'sentry',
            Crypt::encryptString($cleanToken),
            $cleanOrg,
            ['org_slug' => $cleanOrg, 'base_url' => $cleanBase],
        );

        return ['connected' => true, 'org_slug' => $cleanOrg, 'base_url' => $cleanBase];
    }

    public function disconnect(User $user): void
    {
        $this->integrations->deleteConnection((int) $user->id, 'sentry');
    }

    /** @return list<array{id: string, slug: string, name: string, platform: string}> */
    public function projects(User $user): array
    {
        [$token, $org, $base] = $this->resolve($user);
        $resp = Http::withToken($token)->timeout(10)->get("{$base}/api/0/organizations/{$org}/projects/");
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

        $resp = Http::withToken($token)->timeout(10)->get($url, $query);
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
        $resp = Http::withToken($token)->timeout(10)->put("{$base}/api/0/organizations/{$org}/issues/{$cleanId}/", ['status' => $status]);
        if ($resp->status() === 404) {
            $resp = Http::withToken($token)->timeout(10)->put("{$base}/api/0/issues/{$cleanId}/", ['status' => $status]);
        }
        if (! $resp->successful()) {
            $detail = (string) ($resp->json('detail') ?? '');
            $hint = $resp->status() === 403 ? ' Ensure Auth Token has event:write scope.' : '';
            throw new RuntimeException("Failed to update Sentry issue (HTTP {$resp->status()}). {$detail}{$hint}", 422);
        }

        return ['id' => $issueId, 'status' => $status];
    }

    public function notifySummary(User $user, ?string $projectSlug = null): int
    {
        $issues = array_slice($this->issues($user, $projectSlug, 'unresolved'), 0, 5);
        if ($issues === []) {
            return 0;
        }
        $lines = array_map(static fn (array $i): string => "• [{$i['shortId']}] {$i['title']} ({$i['count']} events)", $issues);
        SystemAlertTriggered::dispatch($user, 'sentry', 'Sentry Unresolved Issues ('.count($issues).')', implode("\n", $lines));

        return count($issues);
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
        $resp = Http::withToken($token)->timeout(10)->get("{$base}/api/0/projects/{$org}/{$cleanSlug}/keys/");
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
}
