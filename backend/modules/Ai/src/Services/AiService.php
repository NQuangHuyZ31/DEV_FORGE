<?php

declare(strict_types=1);

namespace Modules\Ai\Services;

use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Modules\Ai\Models\AiConnection;
use Modules\Ai\Repositories\Interfaces\AiRepositoryInterface;
use Modules\Ai\Services\Drivers\AiProviderManager;
use Modules\Core\Support\SafeUrlValidator;
use RuntimeException;

class AiService
{
    private const MAX_CONNECTIONS_PER_USER = 15;

    public function __construct(
        private readonly AiRepositoryInterface $repo,
        private readonly AiProviderManager $providers,
    ) {}

    /** @return list<array<string, mixed>> */
    public function catalog(): array
    {
        return $this->providers->catalog();
    }

    /** @return list<string> */
    public function fetchModels(User $user, string $provider, ?string $rawApiKey = null, ?int $connectionId = null, ?string $baseUrl = null): array
    {
        $cleanProvider = strtolower(trim($provider));
        $driver = $this->providers->driver($cleanProvider);
        $cleanBase = $baseUrl !== null && trim($baseUrl) !== '' ? rtrim(trim($baseUrl), '/') : null;
        if ($cleanBase !== null) {
            $this->assertSafeHttpsBaseUrl($cleanBase);
        }

        $apiKey = $rawApiKey !== null ? trim($rawApiKey) : '';
        if ($apiKey === '' && $connectionId !== null) {
            $conn = $this->requireConnection($user, $connectionId);
            $apiKey = Crypt::decryptString($conn->encrypted_api_key);
            if ($cleanBase === null && $conn->base_url !== null) {
                $cleanBase = $conn->base_url;
            }
        }
        if ($apiKey === '') {
            throw new RuntimeException('API key is required to fetch models.', 422);
        }

        return $driver->fetchModels($apiKey, $cleanBase);
    }

    /** @return list<array<string, mixed>> */
    public function list(User $user): array
    {
        return $this->repo->listForUser((int) $user->id)
            ->map(fn (AiConnection $c): array => $this->format($c))
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function save(User $user, array $payload): array
    {
        $provider = strtolower(trim((string) ($payload['provider'] ?? '')));
        $driver = $this->providers->driver($provider);
        $id = isset($payload['id']) && $payload['id'] ? (int) $payload['id'] : null;

        $baseUrl = isset($payload['base_url']) && trim((string) $payload['base_url']) !== ''
            ? rtrim(trim((string) $payload['base_url']), '/')
            : null;
        if ($driver->requiresBaseUrl() && $baseUrl === null) {
            throw new RuntimeException('Base URL is required for custom AI provider.', 422);
        }
        if ($baseUrl !== null) {
            $this->assertSafeHttpsBaseUrl($baseUrl);
        }

        $rawKey = trim((string) ($payload['api_key'] ?? ''));
        if ($id === null) {
            if ($rawKey === '') {
                throw new RuntimeException('API key is required.', 422);
            }
            $max = (int) config('ai.max_connections_per_user', self::MAX_CONNECTIONS_PER_USER);
            if ($this->repo->countForUser((int) $user->id) >= $max) {
                throw new RuntimeException("Maximum of {$max} AI connections reached.", 422);
            }
        }

        $existing = $id !== null ? $this->requireConnection($user, $id) : null;
        $encryptedKey = $rawKey !== '' ? Crypt::encryptString($rawKey) : (string) $existing?->encrypted_api_key;
        $isFirst = $id === null && $this->repo->countForUser((int) $user->id) === 0;
        $makeDefault = $isFirst || (bool) ($payload['is_default'] ?? ($existing?->is_default ?? false));

        $record = DB::transaction(function () use ($user, $id, $provider, $driver, $payload, $encryptedKey, $baseUrl, $makeDefault, $existing): AiConnection {
            if ($makeDefault) {
                $this->repo->clearDefaultForUser((int) $user->id);
            }

            return $this->repo->saveForUser((int) $user->id, $id, [
                'provider' => $provider,
                'label' => mb_substr(trim((string) ($payload['label'] ?? $driver->label())), 0, 120),
                'encrypted_api_key' => $encryptedKey,
                'base_url' => $baseUrl,
                'model' => mb_substr(trim((string) ($payload['model'] ?? $driver->defaultModel())), 0, 120),
                'temperature' => max(0.0, min(2.0, (float) ($payload['temperature'] ?? ($existing?->temperature ?? 0.3)))),
                'max_tokens' => max(128, min(32768, (int) ($payload['max_tokens'] ?? ($existing?->max_tokens ?? 2048)))),
                'system_instruction' => isset($payload['system_instruction']) && trim((string) $payload['system_instruction']) !== ''
                    ? trim((string) $payload['system_instruction'])
                    : null,
                'task_role' => in_array((string) ($payload['task_role'] ?? 'general'), ['general', 'fast', 'coding'], true)
                    ? (string) ($payload['task_role'] ?? 'general')
                    : 'general',
                'is_default' => $makeDefault,
                'is_fallback' => array_key_exists('is_fallback', $payload) ? (bool) $payload['is_fallback'] : ($existing?->is_fallback ?? false),
                'is_active' => array_key_exists('is_active', $payload) ? (bool) $payload['is_active'] : ($existing?->is_active ?? true),
            ]);
        });

        return $this->format($record);
    }

    /** @return array{ok: bool, latency_ms: int, model: string} */
    public function test(User $user, int $id): array
    {
        $conn = $this->requireConnection($user, $id);
        $driver = $this->providers->driver($conn->provider);
        $apiKey = Crypt::decryptString($conn->encrypted_api_key);

        try {
            $res = $driver->test($apiKey, $conn->model, $conn->base_url);
            $this->repo->saveForUser((int) $user->id, $id, [
                'last_tested_at' => Carbon::now(),
                'last_latency_ms' => $res['latency_ms'],
                'last_error' => null,
            ]);

            return $res;
        } catch (RuntimeException $e) {
            $this->repo->saveForUser((int) $user->id, $id, ['last_error' => mb_substr($e->getMessage(), 0, 250)]);
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, latency_ms: int, model: string}
     */
    public function testInline(User $user, array $payload): array
    {
        $provider = strtolower(trim((string) ($payload['provider'] ?? '')));
        $driver = $this->providers->driver($provider);
        $baseUrl = isset($payload['base_url']) && trim((string) $payload['base_url']) !== ''
            ? rtrim(trim((string) $payload['base_url']), '/')
            : null;
        if ($driver->requiresBaseUrl() && $baseUrl === null) {
            throw new RuntimeException('Base URL is required for custom AI provider.', 422);
        }
        if ($baseUrl !== null) {
            $this->assertSafeHttpsBaseUrl($baseUrl);
        }

        $apiKey = trim((string) ($payload['api_key'] ?? ''));
        $connId = isset($payload['connection_id']) && $payload['connection_id'] ? (int) $payload['connection_id'] : null;
        if ($apiKey === '' && $connId !== null) {
            $existing = $this->requireConnection($user, $connId);
            $apiKey = Crypt::decryptString($existing->encrypted_api_key);
            $baseUrl ??= $existing->base_url;
        }
        if ($apiKey === '') {
            throw new RuntimeException('API key is required.', 422);
        }

        return $driver->test($apiKey, trim((string) ($payload['model'] ?? $driver->defaultModel())), $baseUrl);
    }

    /** @return array<string, mixed> */
    public function toggleActive(User $user, int $id, bool $active): array
    {
        $this->requireConnection($user, $id);
        $updated = $this->repo->saveForUser((int) $user->id, $id, ['is_active' => $active]);

        return $this->format($updated);
    }

    /** @return array<string, mixed> */
    public function setDefault(User $user, int $id): array
    {
        $this->requireConnection($user, $id);

        $updated = DB::transaction(function () use ($user, $id): AiConnection {
            $this->repo->clearDefaultForUser((int) $user->id);

            return $this->repo->saveForUser((int) $user->id, $id, ['is_default' => true, 'is_active' => true]);
        });

        return $this->format($updated);
    }

    public function delete(User $user, int $id): void
    {
        if (! $this->repo->deleteForUser((int) $user->id, $id)) {
            throw new RuntimeException('AI connection not found.', 404);
        }
    }

    /** @return array{content: string, model: string, latency_ms: int, provider: string, fallback_used: bool} */
    public function complete(User $user, string $prompt, ?string $systemPrompt = null, ?int $connectionId = null, ?string $taskRole = null): array
    {
        return $this->runWithFallback($user, $connectionId, $taskRole, function (AiConnection $conn) use ($user, $prompt, $systemPrompt): array {
            return $this->executeOnConnection($user, $conn, $prompt, $systemPrompt, null);
        });
    }

    /**
     * @param  callable(string): void  $onDelta
     * @return array{content: string, model: string, latency_ms: int, provider: string, fallback_used: bool}
     */
    public function stream(User $user, string $prompt, ?string $systemPrompt, ?int $connectionId, ?string $taskRole, callable $onDelta): array
    {
        $emitted = false;
        $wrappedDelta = function (string $chunk) use (&$emitted, $onDelta): void {
            $emitted = true;
            $onDelta($chunk);
        };

        return $this->runWithFallback(
            $user,
            $connectionId,
            $taskRole,
            fn (AiConnection $conn): array => $this->executeOnConnection($user, $conn, $prompt, $systemPrompt, $wrappedDelta),
            static fn (): bool => ! $emitted,
        );
    }

    /**
     * @param  callable(AiConnection): array{content: string, model: string, latency_ms: int, tokens: int}  $runner
     * @param  null|callable(): bool  $canFallback
     * @return array{content: string, model: string, latency_ms: int, provider: string, fallback_used: bool}
     */
    private function runWithFallback(User $user, ?int $connectionId, ?string $taskRole, callable $runner, ?callable $canFallback = null): array
    {
        $conn = $this->resolvePrimaryConnection($user, $connectionId, $taskRole);
        if (! $conn || ! $conn->is_active) {
            throw new RuntimeException('No active AI connection configured. Please add one in AI Settings.', 422);
        }

        try {
            $res = $runner($conn);

            return [...$res, 'provider' => $conn->provider, 'fallback_used' => false];
        } catch (RuntimeException $primaryErr) {
            if ($connectionId !== null || ($canFallback !== null && ! $canFallback())) {
                throw $primaryErr;
            }
            $fallback = $this->repo->findFallbackForUser((int) $user->id, (int) $conn->id);
            if (! $fallback) {
                throw $primaryErr;
            }
            $res = $runner($fallback);

            return [...$res, 'provider' => $fallback->provider, 'fallback_used' => true];
        }
    }

    private function resolvePrimaryConnection(User $user, ?int $connectionId, ?string $taskRole): ?AiConnection
    {
        if ($connectionId !== null) {
            return $this->requireConnection($user, $connectionId);
        }
        if ($taskRole !== null && in_array($taskRole, ['fast', 'coding'], true)) {
            $roleConn = $this->repo->findByRoleForUser((int) $user->id, $taskRole);
            if ($roleConn) {
                return $roleConn;
            }
        }

        return $this->repo->findDefaultForUser((int) $user->id);
    }

    /**
     * @param  null|callable(string): void  $onDelta
     * @return array{content: string, model: string, latency_ms: int, tokens: int}
     */
    private function executeOnConnection(User $user, AiConnection $conn, string $prompt, ?string $systemPrompt, ?callable $onDelta): array
    {
        $driver = $this->providers->driver($conn->provider);
        $apiKey = Crypt::decryptString($conn->encrypted_api_key);
        $mergedSystem = trim(implode("\n\n", array_filter([
            $conn->system_instruction ? trim($conn->system_instruction) : null,
            $systemPrompt !== null && trim($systemPrompt) !== '' ? trim($systemPrompt) : null,
        ])));
        $options = [
            'temperature' => (float) ($conn->temperature ?? 0.3),
            'max_tokens' => (int) ($conn->max_tokens ?? 2048),
        ];

        try {
            $sys = $mergedSystem !== '' ? $mergedSystem : null;
            $res = $onDelta !== null
                ? $driver->stream($apiKey, $conn->model, $prompt, $sys, $conn->base_url, $options, $onDelta)
                : $driver->complete($apiKey, $conn->model, $prompt, $sys, $conn->base_url, $options);
            $this->repo->saveForUser((int) $user->id, (int) $conn->id, [
                'total_requests' => (int) $conn->total_requests + 1,
                'total_tokens' => (int) $conn->total_tokens + (int) ($res['tokens'] ?? 0),
                'last_latency_ms' => $res['latency_ms'],
                'last_tested_at' => Carbon::now(),
                'last_error' => null,
            ]);

            return $res;
        } catch (RuntimeException $e) {
            $this->repo->saveForUser((int) $user->id, (int) $conn->id, ['last_error' => mb_substr($e->getMessage(), 0, 250)]);
            throw $e;
        }
    }

    private function requireConnection(User $user, int $id): AiConnection
    {
        $conn = $this->repo->findForUser((int) $user->id, $id);
        if (! $conn) {
            throw new RuntimeException('AI connection not found.', 404);
        }

        return $conn;
    }

    /** @return array<string, mixed> */
    private function format(AiConnection $c): array
    {
        return [
            'id' => (int) $c->id,
            'provider' => $c->provider,
            'label' => $c->label,
            'masked_key' => $this->maskKey($c->encrypted_api_key),
            'base_url' => $c->base_url,
            'model' => $c->model,
            'temperature' => (float) ($c->temperature ?? 0.3),
            'max_tokens' => (int) ($c->max_tokens ?? 2048),
            'system_instruction' => $c->system_instruction,
            'task_role' => (string) ($c->task_role ?? 'general'),
            'is_default' => (bool) $c->is_default,
            'is_fallback' => (bool) ($c->is_fallback ?? false),
            'is_active' => (bool) $c->is_active,
            'last_tested_at' => $c->last_tested_at?->toIso8601String(),
            'total_requests' => (int) ($c->total_requests ?? 0),
            'total_tokens' => (int) ($c->total_tokens ?? 0),
            'last_latency_ms' => $c->last_latency_ms !== null ? (int) $c->last_latency_ms : null,
            'last_error' => $c->last_error,
        ];
    }

    private function assertSafeHttpsBaseUrl(string $baseUrl): void
    {
        if (! str_starts_with(strtolower($baseUrl), 'https://')) {
            throw new RuntimeException('Only HTTPS base URLs are allowed for AI providers.', 422);
        }
        SafeUrlValidator::assertSafeUrl($baseUrl, 422);
    }

    private function maskKey(string $encrypted): string
    {
        try {
            $plain = Crypt::decryptString($encrypted);
            if (strlen($plain) <= 8) {
                return '••••••••';
            }

            return substr($plain, 0, 4).'••••'.substr($plain, -4);
        } catch (\Throwable) {
            return '••••••••';
        }
    }
}
