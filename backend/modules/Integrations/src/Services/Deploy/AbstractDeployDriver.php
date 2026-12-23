<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Deploy;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Shared HTTP client, assertion, log normalization, and pagination helpers for deploy drivers.
 */
abstract class AbstractDeployDriver implements DeployDriverInterface
{
    /**
     * @param  array<string, mixed>  $credentials
     */
    protected function bearerClient(string $baseUrl, array $credentials): PendingRequest
    {
        return Http::baseUrl($baseUrl)
            ->withToken((string) ($credentials['token'] ?? ''))
            ->acceptJson()
            ->timeout((int) config('integrations.http_timeout', 15));
    }

    protected function assertOk(bool $ok, string $message): void
    {
        if (! $ok) {
            throw new RuntimeException($message, 422);
        }
    }

    protected function normalizeLogLevel(string $raw): string
    {
        $lower = strtolower($raw);
        if (str_contains($lower, 'error') || str_contains($lower, 'fail')) {
            return 'error';
        }
        if (str_contains($lower, 'warn')) {
            return 'warn';
        }

        return 'info';
    }

    /**
     * @param  list<array<string, mixed>>  $items
     * @return array{items: list<array<string, mixed>>, next_cursor: ?string, has_more: bool}
     */
    protected function paginatedResult(array $items, ?string $nextCursor): array
    {
        return [
            'items' => $items,
            'next_cursor' => $nextCursor,
            'has_more' => $nextCursor !== null,
        ];
    }

    /**
     * Normalize build settings keys across providers using a provider-specific field map.
     *
     * @param  array<string, mixed>  $payload
     * @param  array<string, string>  $fieldMap
     * @return array<string, string|null>
     */
    protected function extractBuildSettings(array $payload, array $fieldMap, bool $includeNulls = false): array
    {
        $body = [];
        foreach ($fieldMap as $in => $out) {
            if (! array_key_exists($in, $payload)) {
                continue;
            }
            $val = $payload[$in] === null ? '' : trim((string) $payload[$in]);
            if ($val !== '') {
                $body[$out] = $val;
            } elseif ($includeNulls) {
                $body[$out] = null;
            }
        }

        return $body;
    }

    /**
     * Normalize environment variable rows ({ key, value, targets }) across providers.
     *
     * @param  array<int, mixed>  $rows
     * @return list<array{key: string, value: string, targets: list<string>}>
     */
    protected function extractEnvEntries(array $rows): array
    {
        $entries = [];
        foreach ($rows as $row) {
            if (! is_array($row) || trim((string) ($row['key'] ?? '')) === '') {
                continue;
            }
            $entries[] = [
                'key' => trim((string) $row['key']),
                'value' => (string) ($row['value'] ?? ''),
                'targets' => ! empty($row['targets']) ? array_values(array_map('strval', (array) $row['targets'])) : ['production', 'preview'],
            ];
        }

        return $entries;
    }
}
