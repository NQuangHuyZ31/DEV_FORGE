<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use Modules\Core\Support\SafeUrlValidator;
use RuntimeException;

class OpsUrlGuard
{
    /** @return array{url: string, host: string, port: int, scheme: string} */
    public static function assertSafeUrl(string $rawUrl, bool $httpsOnly = false): array
    {
        $url = trim($rawUrl);
        SafeUrlValidator::assertSafeUrl($url, 422);

        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        if ($httpsOnly && $scheme !== 'https') {
            throw new RuntimeException('Only HTTPS URLs are allowed.', 422);
        }

        $host = strtolower(trim((string) ($parts['host'] ?? ''), '[]'));
        $port = isset($parts['port']) ? (int) $parts['port'] : ($scheme === 'https' ? 443 : 80);

        return ['url' => $url, 'host' => $host, 'port' => $port, 'scheme' => $scheme];
    }
}
