<?php

declare(strict_types=1);

namespace Modules\Integrations\Services;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Modules\Integrations\Models\PinnedIntegrationResource;
use Modules\Integrations\Models\UserIntegration;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;
use Modules\Integrations\Services\CloudStorage\CloudStorageManager;
use Modules\Integrations\Services\Providers\GitHub\GitHubApiService;
use RuntimeException;

class IntegrationRegistryService
{
    public function __construct(
        private readonly IntegrationRepositoryInterface $repository,
        private readonly GitHubApiService $githubApi,
        private readonly CloudStorageManager $cloudStorage,
    ) {}

    /** @return array<string, mixed> */
    public function getStatusForUser(User $user, ?string $provider = null): array
    {
        $connections = $this->repository->listConnectionsForUser((int) $user->id)
            ->map(fn (UserIntegration $item): array => [
                'provider' => $item->provider,
                'connected' => true,
                'account_username' => $item->account_username,
                'metadata' => $item->metadata ?? [],
                'updated_at' => $item->updated_at?->toIso8601String(),
            ])
            ->values();

        $pinned = $this->repository->listPinnedResources((int) $user->id, $provider)
            ->map(fn (PinnedIntegrationResource $res): array => [
                'id' => $res->id,
                'provider' => $res->provider,
                'resource_key' => $res->resource_key,
                'label' => $res->label,
                'metadata' => $res->metadata ?? [],
            ])
            ->values();

        return [
            'connections' => $connections,
            'pinned_resources' => $pinned,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function connectProvider(User $user, string $provider, array $payload): array
    {
        if ($provider === 'github') {
            $token = (string) ($payload['token'] ?? '');
            $profile = $this->githubApi->verifyToken($token);
            $saved = $this->repository->upsertConnection(
                (int) $user->id,
                $provider,
                Crypt::encryptString($token),
                $profile['login'] ?? null,
                ['avatar_url' => $profile['avatar_url'] ?? null, 'name' => $profile['name'] ?? null],
            );

            return $this->formatConnection($saved);
        }

        if (! $this->cloudStorage->supports($provider)) {
            throw new RuntimeException('Unsupported integration provider.', 422);
        }

        $credentials = (array) ($payload['credentials'] ?? []);
        $config = (array) ($payload['config'] ?? []);
        $verified = $this->cloudStorage->driver($provider)->verify($credentials, $config);

        $encodedCredentials = json_encode($credentials, JSON_THROW_ON_ERROR);
        $saved = $this->repository->upsertConnection(
            (int) $user->id,
            $provider,
            Crypt::encryptString($encodedCredentials),
            $verified['account_label'],
            $verified['metadata'],
        );

        return $this->formatConnection($saved);
    }

    public function disconnectProvider(User $user, string $provider): bool
    {
        return $this->repository->deleteConnection((int) $user->id, $provider);
    }

    public function getDecryptedToken(?User $user, string $provider): ?string
    {
        if (! $user) {
            return null;
        }
        $conn = $this->repository->findConnection((int) $user->id, $provider);
        if (! $conn) {
            return null;
        }

        try {
            return Crypt::decryptString($conn->encrypted_token);
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * @return array{credentials: array<string, mixed>, config: array<string, mixed>}|null
     */
    public function getCloudConnection(?User $user, string $provider): ?array
    {
        if (! $user) {
            return null;
        }
        $conn = $this->repository->findConnection((int) $user->id, $provider);
        if (! $conn) {
            return null;
        }

        try {
            $decoded = json_decode(Crypt::decryptString($conn->encrypted_token), true, 512, JSON_THROW_ON_ERROR);
            if (! is_array($decoded)) {
                return null;
            }

            return [
                'credentials' => $decoded,
                'config' => $conn->metadata ?? [],
            ];
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * @param  array<string, mixed>  $metadata
     * @return array<string, mixed>
     */
    public function pinResource(User $user, string $provider, string $resourceKey, ?string $label, array $metadata = []): array
    {
        $res = $this->repository->upsertPinnedResource((int) $user->id, $provider, $resourceKey, $label, $metadata);

        return [
            'id' => $res->id,
            'provider' => $res->provider,
            'resource_key' => $res->resource_key,
            'label' => $res->label,
            'metadata' => $res->metadata ?? [],
        ];
    }

    public function unpinResource(User $user, int $resourceId): bool
    {
        return $this->repository->deletePinnedResource((int) $user->id, $resourceId);
    }

    /** @return array<string, mixed> */
    private function formatConnection(UserIntegration $saved): array
    {
        return [
            'provider' => $saved->provider,
            'connected' => true,
            'account_username' => $saved->account_username,
            'metadata' => $saved->metadata ?? [],
        ];
    }
}
