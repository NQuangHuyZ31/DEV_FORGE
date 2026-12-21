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
}
