<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Ops;

use RuntimeException;

class OpsUrlGuard
{
    /** @return array{url: string, host: string, port: int, scheme: string} */
    public static function assertSafeUrl(string $rawUrl, bool $httpsOnly = false): array
    {
        $url = trim($rawUrl);
        $parts = parse_url($url);
        if (! is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
            throw new RuntimeException('Invalid URL format.', 422);
        }

        $scheme = strtolower((string) $parts['scheme']);
        $allowed = $httpsOnly ? ['https'] : ['http', 'https'];
        if (! in_array($scheme, $allowed, true)) {
            throw new RuntimeException($httpsOnly ? 'Only HTTPS URLs are allowed.' : 'Only HTTP and HTTPS URLs are allowed.', 422);
        }

        $host = strtolower(trim((string) $parts['host'], '[]'));
        if ($host === '' || $host === 'localhost' || $host === '::1') {
            throw new RuntimeException('Localhost or private hosts are blocked.', 422);
        }

        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : self::resolveIps($host);
        if ($ips === []) {
            throw new RuntimeException('Could not resolve target host.', 422);
        }

        foreach ($ips as $ip) {
            if (! self::isPublicIp($ip)) {
                throw new RuntimeException('Private, loopback, or reserved IP ranges are blocked.', 422);
            }
        }

        $port = isset($parts['port']) ? (int) $parts['port'] : ($scheme === 'https' ? 443 : 80);

        return ['url' => $url, 'host' => $host, 'port' => $port, 'scheme' => $scheme];
    }

    /** @return list<string> */
    private static function resolveIps(string $host): array
    {
        $v4 = gethostbynamel($host);
        $ips = is_array($v4) ? $v4 : [];
        if (function_exists('dns_get_record')) {
            $records = @dns_get_record($host, DNS_A | DNS_AAAA);
            if (is_array($records)) {
                foreach ($records as $rec) {
                    if (! empty($rec['ip'])) {
                        $ips[] = (string) $rec['ip'];
                    } elseif (! empty($rec['ipv6'])) {
                        $ips[] = (string) $rec['ipv6'];
                    }
                }
            }
        }

        return array_values(array_unique($ips));
    }

    private static function isPublicIp(string $ip): bool
    {
        if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return false;
        }
        if (str_starts_with(strtolower($ip), '::ffff:')) {
            $mapped = substr($ip, 7);
            if (filter_var($mapped, FILTER_VALIDATE_IP) && ! filter_var($mapped, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                return false;
            }
        }

        return true;
    }
}
