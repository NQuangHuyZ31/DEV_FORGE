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
            SafeUrlValidator::assertSafeUrl($cleanBase, 422);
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
            SafeUrlValidator::assertSafeUrl($baseUrl, 422);
        }

        $rawKey = trim((string) ($payload['api_key'] ?? ''));
        if ($id === null) {
            if ($rawKey === '') {
                throw new RuntimeException('API key is required.', 422);
            }
            if ($this->repo->countForUser((int) $user->id) >= self::MAX_CONNECTIONS_PER_USER) {
                throw new RuntimeException('Maximum of 15 AI connections reached.', 422);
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
                'is_default' => $makeDefault,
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

        $res = $driver->test($apiKey, $conn->model, $conn->base_url);
        $this->repo->saveForUser((int) $user->id, $id, ['last_tested_at' => Carbon::now()]);

        return $res;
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

    /** @return array{content: string, model: string, latency_ms: int, provider: string} */
    public function complete(User $user, string $prompt, ?string $systemPrompt = null, ?int $connectionId = null): array
    {
        $conn = $connectionId !== null
            ? $this->requireConnection($user, $connectionId)
            : $this->repo->findDefaultForUser((int) $user->id);

        if (! $conn || ! $conn->is_active) {
            throw new RuntimeException('No active AI connection configured. Please add one in AI Settings.', 422);
        }

        $driver = $this->providers->driver($conn->provider);
        $apiKey = Crypt::decryptString($conn->encrypted_api_key);
        $res = $driver->complete($apiKey, $conn->model, $prompt, $systemPrompt, $conn->base_url);

        return [...$res, 'provider' => $conn->provider];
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
            'is_default' => (bool) $c->is_default,
            'is_active' => (bool) $c->is_active,
            'last_tested_at' => $c->last_tested_at?->toIso8601String(),
        ];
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
