<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Connectors;

use Modules\Integrations\Services\CloudStorage\CloudStorageManager;

/**
 * Verifies cloud storage credentials via CloudStorageManager and serializes secrets.
 */
class CloudStorageConnector implements IntegrationConnectorInterface
{
    public function __construct(
        private readonly CloudStorageManager $cloudStorage,
    ) {}

    public function supports(string $provider): bool
    {
        return $this->cloudStorage->supports($provider);
    }

    public function connect(string $provider, array $payload): array
    {
        $credentials = (array) ($payload['credentials'] ?? []);
        $config = (array) ($payload['config'] ?? []);
        $verified = $this->cloudStorage->driver($provider)->verify($credentials, $config);

        return [
            'secret' => json_encode($credentials, JSON_THROW_ON_ERROR),
            'account_username' => $verified['account_label'],
            'metadata' => $verified['metadata'],
        ];
    }
}
