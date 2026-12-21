<?php

declare(strict_types=1);

namespace Modules\ApiClient\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\UriInterface;
use Modules\Core\Support\SafeUrlValidator;
use RuntimeException;

class ProxyForwardService
{
    private const MAX_RESPONSE_BYTES = 5_242_880; // 5 MB

    /** @var array<int, string> */
    private const STRIPPED_HEADERS = [
        'host',
        'origin',
        'referer',
        'cookie',
        'connection',
        'content-length',
        'transfer-encoding',
    ];

    /**
     * @param array<string, mixed> $validated
     * @return array<string, mixed>
     */
    public function forward(array $validated): array
    {
        $url = (string) $validated['url'];
        $this->assertSafeTargetUrl($url);

        $method = strtoupper((string) $validated['method']);
        $headers = $this->sanitizeHeaders($validated['headers'] ?? []);
        $timeoutSeconds = max(1, (int) ceil(((int) ($validated['timeoutMs'] ?? 15000)) / 1000));
        $body = isset($validated['data']) ? (string) $validated['data'] : null;

        $startedAt = microtime(true);

        try {
            $pending = Http::withHeaders($headers)
                ->timeout($timeoutSeconds)
                ->connectTimeout(min(10, $timeoutSeconds))
                ->withOptions([
                    'allow_redirects' => [
                        'max' => 3,
                        'strict' => true,
                        'on_redirect' => function (
                            RequestInterface $request,
                            ResponseInterface $response,
                            UriInterface $uri,
                        ): void {
                            $this->assertSafeTargetUrl((string) $uri);
                        },
                    ],
                ]);

            $options = [];
            if ($body !== null && $body !== '' && ! in_array($method, ['GET', 'HEAD'], true)) {
                $options['body'] = $body;
            }

            $response = $pending->send($method, $url, $options);
        } catch (ConnectionException $e) {
            Log::warning('API Client proxy connection failed.', [
                'url' => $url,
                'error' => $e->getMessage(),
            ]);

            throw new RuntimeException('Failed to connect to target URL.', 502, $e);
        }

        $rawBody = $response->body();
        if (strlen($rawBody) > self::MAX_RESPONSE_BYTES) {
            throw new RuntimeException('Target response exceeds 5 MB limit.', 413);
        }

        $durationMs = (int) round((microtime(true) - $startedAt) * 1000);
        $decoded = $response->json();

        return [
            'status' => $response->status(),
            'statusText' => $response->reason(),
            'headers' => $this->flattenHeaders($response->headers()),
            'data' => $decoded !== null ? $decoded : $rawBody,
            'durationMs' => $durationMs,
        ];
    }

    public function assertSafeTargetUrl(string $url): void
    {
        SafeUrlValidator::assertSafeUrl($url, 403);
    }

    /**
     * @param array<mixed> $rawHeaders
     * @return array<string, string>
     */
    private function sanitizeHeaders(array $rawHeaders): array
    {
        $clean = [];
        foreach ($rawHeaders as $key => $value) {
            $name = trim((string) $key);
            if ($name === '' || in_array(strtolower($name), self::STRIPPED_HEADERS, true)) {
                continue;
            }
            $clean[$name] = is_scalar($value) ? (string) $value : '';
        }

        return $clean;
    }

    /**
     * @param array<string, array<int, string>|string> $headers
     * @return array<string, string>
     */
    private function flattenHeaders(array $headers): array
    {
        $flat = [];
        foreach ($headers as $name => $values) {
            $flat[strtolower($name)] = is_array($values) ? implode(', ', $values) : (string) $values;
        }

        return $flat;
    }
}
