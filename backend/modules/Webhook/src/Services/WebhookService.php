<?php

declare(strict_types=1);

namespace Modules\Webhook\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Modules\Core\Support\SafeUrlValidator;
use Modules\Webhook\Models\WebhookEndpoint;
use Modules\Webhook\Models\WebhookRequest;
use Modules\Webhook\Repositories\Interfaces\WebhookRepositoryInterface;
use RuntimeException;
use Throwable;

class WebhookService
{
    private const MAX_BODY_BYTES = 262144;
    private const MAX_STORED_REQUESTS = 100;
    private const MAX_ENDPOINTS_PER_USER = 20;
    private const HOP_HEADERS = ['host', 'content-length', 'connection', 'accept-encoding', 'cookie', 'cf-connecting-ip', 'true-client-ip', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto'];

    public function __construct(
        private readonly WebhookRepositoryInterface $repo,
    ) {}

    /** @return list<array<string, mixed>> */
    public function listEndpoints(User $user): array
    {
        return $this->repo->listEndpointsForUser((int) $user->id)
            ->map(fn (WebhookEndpoint $e): array => $this->formatEndpoint($e))
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    public function createEndpoint(User $user, string $name): array
    {
        if ($this->repo->countEndpointsForUser((int) $user->id) >= self::MAX_ENDPOINTS_PER_USER) {
            throw new RuntimeException('Maximum of 20 webhook endpoints reached.', 422);
        }

        $endpoint = $this->repo->createEndpointForUser((int) $user->id, [
            'name' => mb_substr(trim($name), 0, 120),
            'token' => bin2hex(random_bytes(20)),
            'response_status' => 200,
            'response_content_type' => 'application/json',
            'response_body' => '{"ok":true,"received":true}',
            'is_active' => true,
        ]);

        return $this->formatEndpoint($endpoint);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function updateMockResponse(User $user, int $endpointId, array $payload): array
    {
        $endpoint = $this->requireEndpoint($user, $endpointId);
        $updated = $this->repo->updateEndpoint($endpoint, [
            'name' => isset($payload['name']) ? mb_substr(trim((string) $payload['name']), 0, 120) : $endpoint->name,
            'response_status' => (int) ($payload['response_status'] ?? $endpoint->response_status),
            'response_content_type' => mb_substr(trim((string) ($payload['response_content_type'] ?? $endpoint->response_content_type)), 0, 120),
            'response_body' => isset($payload['response_body']) ? (string) $payload['response_body'] : null,
            'response_headers' => $this->sanitizeHeaders($payload['response_headers'] ?? $endpoint->response_headers),
            'response_delay_ms' => max(0, min(5000, (int) ($payload['response_delay_ms'] ?? $endpoint->response_delay_ms))),
            'is_active' => array_key_exists('is_active', $payload) ? (bool) $payload['is_active'] : $endpoint->is_active,
        ]);

        return $this->formatEndpoint($updated);
    }

    /** @return array<string, mixed> */
    public function rotateToken(User $user, int $endpointId): array
    {
        $endpoint = $this->requireEndpoint($user, $endpointId);
        $updated = $this->repo->updateEndpoint($endpoint, [
            'token' => bin2hex(random_bytes(20)),
        ]);

        return $this->formatEndpoint($updated);
    }

    public function deleteEndpoint(User $user, int $endpointId): void
    {
        if (! $this->repo->deleteEndpointForUser((int) $user->id, $endpointId)) {
            throw new RuntimeException('Webhook endpoint not found.', 404);
        }
    }

    /** @return list<array<string, mixed>> */
    public function listRequests(User $user, int $endpointId, int $limit = 50): array
    {
        $this->requireEndpoint($user, $endpointId);

        return $this->repo->listRequestsForEndpoint($endpointId, max(1, min(100, $limit)))
            ->map(fn (WebhookRequest $r): array => $this->formatRequest($r))
            ->values()
            ->all();
    }

    public function clearRequests(User $user, int $endpointId): int
    {
        $this->requireEndpoint($user, $endpointId);

        return $this->repo->clearRequestsForEndpoint($endpointId);
    }

    public function deleteRequest(User $user, int $endpointId, int $requestId): void
    {
        $this->requireEndpoint($user, $endpointId);
        if (! $this->repo->deleteRequestForEndpoint($endpointId, $requestId)) {
            throw new RuntimeException('Webhook request not found.', 404);
        }
    }

    /**
     * @param  array<string, string>  $headers
     * @return array{status: int, latency_ms: int, body: string}
     */
    public function sendOutbound(string $url, string $method, array $headers = [], string $body = ''): array
    {
        $cleanUrl = trim($url);
        SafeUrlValidator::assertSafeUrl($cleanUrl, 422);

        $safeHeaders = $this->sanitizeHeaders($headers);
        $contentType = $safeHeaders['Content-Type'] ?? $safeHeaders['content-type'] ?? 'application/json';
        $upperMethod = strtoupper(trim($method));

        $start = microtime(true);
        try {
            $pending = Http::withHeaders($safeHeaders)->timeout(10)->withoutRedirecting();
            if ($upperMethod !== 'GET') {
                $pending = $pending->withBody($body, $contentType);
            }
            $resp = $pending->send($upperMethod, $cleanUrl);
        } catch (Throwable $e) {
            Log::warning('Webhook outbound proxy failed', ['error' => $e->getMessage()]);
            throw new RuntimeException('Failed to reach target webhook URL.', 502);
        }

        return [
            'status' => $resp->status(),
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'body' => mb_substr($resp->body(), 0, 16384),
        ];
    }

    /** @return array{status: int, latency_ms: int, body: string} */
    public function replayRequest(User $user, int $endpointId, int $requestId, string $targetUrl): array
    {
        $this->requireEndpoint($user, $endpointId);
        $record = $this->repo->findRequestForEndpoint($endpointId, $requestId);
        if (! $record) {
            throw new RuntimeException('Webhook request not found.', 404);
        }

        $cleanUrl = trim($targetUrl);
        SafeUrlValidator::assertSafeUrl($cleanUrl, 422);

        $headers = [];
        foreach (is_array($record->headers) ? $record->headers : [] as $k => $v) {
            $lower = strtolower((string) $k);
            if (! in_array($lower, self::HOP_HEADERS, true) && is_scalar($v)) {
                $headers[(string) $k] = (string) $v;
            }
        }

        $start = microtime(true);
        try {
            $resp = Http::withHeaders($headers)
                ->withBody((string) ($record->body ?? ''), (string) ($record->content_type ?: 'application/json'))
                ->timeout(10)
                ->withoutRedirecting()
                ->send($record->method, $cleanUrl, ['query' => is_array($record->query_params) ? $record->query_params : []]);
        } catch (Throwable $e) {
            Log::warning('Webhook replay failed', ['endpoint_id' => $endpointId, 'error' => $e->getMessage()]);
            throw new RuntimeException('Failed to reach replay target URL.', 502);
        }

        return [
            'status' => $resp->status(),
            'latency_ms' => (int) round((microtime(true) - $start) * 1000),
            'body' => mb_substr($resp->body(), 0, 16384),
        ];
    }

    public function captureIncoming(Request $request, string $token): ?WebhookEndpoint
    {
        $endpoint = $this->repo->findActiveEndpointByToken(trim($token));
        if (! $endpoint) {
            return null;
        }

        $rawBody = $request->getContent();
        $sizeBytes = strlen($rawBody);
        $storedBody = $sizeBytes > self::MAX_BODY_BYTES ? substr($rawBody, 0, self::MAX_BODY_BYTES) : $rawBody;

        $headers = [];
        foreach ($request->headers->all() as $key => $values) {
            $headers[(string) $key] = is_array($values) ? implode(', ', $values) : (string) $values;
        }

        $this->repo->createRequestForEndpoint((int) $endpoint->id, [
            'method' => strtoupper($request->method()),
            'ip_address' => $request->ip(),
            'headers' => $headers,
            'query_params' => $request->query(),
            'body' => $storedBody,
            'content_type' => $request->header('Content-Type') ? mb_substr((string) $request->header('Content-Type'), 0, 180) : null,
            'size_bytes' => $sizeBytes,
            'received_at' => Carbon::now(),
        ]);

        $this->repo->pruneOldRequests((int) $endpoint->id, self::MAX_STORED_REQUESTS);

        return $endpoint;
    }

    private function requireEndpoint(User $user, int $endpointId): WebhookEndpoint
    {
        $endpoint = $this->repo->findEndpointForUser((int) $user->id, $endpointId);
        if (! $endpoint) {
            throw new RuntimeException('Webhook endpoint not found.', 404);
        }

        return $endpoint;
    }

    /** @return array<string, mixed> */
    private function formatEndpoint(WebhookEndpoint $e): array
    {
        return [
            'id' => (int) $e->id,
            'name' => $e->name,
            'token' => $e->token,
            'url' => $this->buildEndpointUrl($e->token),
            'response_status' => (int) $e->response_status,
            'response_content_type' => $e->response_content_type,
            'response_body' => $e->response_body ?? '',
            'response_headers' => is_array($e->response_headers) ? $e->response_headers : [],
            'response_delay_ms' => (int) ($e->response_delay_ms ?? 0),
            'is_active' => (bool) $e->is_active,
            'requests_count' => isset($e->requests_count) ? (int) $e->requests_count : 0,
            'created_at' => $e->created_at?->toIso8601String(),
        ];
    }

    /** @return array<string, mixed> */
    private function formatRequest(WebhookRequest $r): array
    {
        return [
            'id' => (int) $r->id,
            'endpoint_id' => (int) $r->endpoint_id,
            'method' => $r->method,
            'ip_address' => $r->ip_address,
            'headers' => is_array($r->headers) ? $r->headers : [],
            'query_params' => is_array($r->query_params) ? $r->query_params : [],
            'body' => $r->body ?? '',
            'content_type' => $r->content_type,
            'size_bytes' => (int) $r->size_bytes,
            'received_at' => $r->received_at?->toIso8601String(),
        ];
    }

    /**
     * @param  mixed  $raw
     * @return array<string, string>
     */
    private function sanitizeHeaders(mixed $raw): array
    {
        if (! is_array($raw)) {
            return [];
        }
        $clean = [];
        foreach ($raw as $k => $v) {
            $name = preg_replace('/[\r\n]/', '', trim((string) $k)) ?? '';
            if ($name === '' || in_array(strtolower($name), self::HOP_HEADERS, true) || ! is_scalar($v)) {
                continue;
            }
            $clean[mb_substr($name, 0, 100)] = mb_substr(preg_replace('/[\r\n]/', '', (string) $v) ?? '', 0, 1000);
        }

        return $clean;
    }

    private function buildEndpointUrl(string $token): string
    {
        $generated = url('/api/webhook/in/hook/'.rawurlencode($token));
        $host = (string) parse_url($generated, PHP_URL_HOST);
        if ($host !== '' && ! in_array($host, ['localhost', '127.0.0.1'], true) && str_starts_with($generated, 'http://')) {
            return 'https://'.substr($generated, 7);
        }

        return $generated;
    }
}
