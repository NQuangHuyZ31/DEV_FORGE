<?php

declare(strict_types=1);

namespace Modules\Core\Support;

use RuntimeException;

/**
 * Shared SSRF guard for validating outbound HTTP/HTTPS URLs and blocking local/private IPs.
 */
final class SafeUrlValidator
{
    public static function assertSafeUrl(string $url, int $blockedStatus = 403): void
    {
        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = trim(strtolower((string) ($parts['host'] ?? '')), '[]');

        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            throw new RuntimeException('Only valid http:// and https:// URLs are allowed.', 422);
        }

        if ($host === 'localhost' || str_ends_with($host, '.localhost') || str_ends_with($host, '.local')) {
            throw new RuntimeException('Requests to local or internal hostnames are blocked.', $blockedStatus);
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            self::assertPublicIp($host, $blockedStatus);

            return;
        }

        foreach (self::resolveHostIps($host) as $ip) {
            self::assertPublicIp($ip, $blockedStatus);
        }
    }

    /**
     * @return list<string>
     */
    public static function resolveHostIps(string $host): array
    {
        $resolved = [];

        // Prefer IPv4 first so servers without IPv6 outbound routing connect reliably
        $ips = @gethostbynamel($host);
        if (is_array($ips)) {
            foreach ($ips as $ip) {
                $resolved[] = $ip;
            }
        }

        $records = @dns_get_record($host, DNS_A | DNS_AAAA);
        if (is_array($records)) {
            foreach ($records as $record) {
                if (! empty($record['ip'])) {
                    $resolved[] = (string) $record['ip'];
                }
            }
            foreach ($records as $record) {
                if (! empty($record['ipv6'])) {
                    $resolved[] = (string) $record['ipv6'];
                }
            }
        }

        return array_values(array_unique($resolved));
    }

    public static function assertPublicIp(string $ip, int $blockedStatus = 403): void
    {
        $packed = @inet_pton($ip);
        if ($packed !== false && strlen($packed) === 16 && str_starts_with($packed, "\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\xff\xff")) {
            $mappedIpv4 = inet_ntop(substr($packed, 12, 4));
            if (is_string($mappedIpv4)) {
                self::assertPublicIp($mappedIpv4, $blockedStatus);

                return;
            }
        }

        $isPublic = filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE,
        );

        if ($isPublic === false) {
            throw new RuntimeException('Requests to private, loopback, or reserved IP addresses are blocked.', $blockedStatus);
        }
    }
}
