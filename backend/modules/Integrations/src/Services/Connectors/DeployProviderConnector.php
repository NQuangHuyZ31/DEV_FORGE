<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Connectors;

use Modules\Integrations\Services\Deploy\DeployProviderManager;

/**
 * Verifies Vercel, Netlify, or Cloudflare Pages credentials and prepares encrypted storage payload.
 */
class DeployProviderConnector implements IntegrationConnectorInterface
{
    public function __construct(
        private readonly DeployProviderManager $deployManager,
    ) {}

    public function supports(string $provider): bool
    {
        return $this->deployManager->supports($provider);
    }

    public function connect(string $provider, array $payload): array
    {
        $credentials = (array) ($payload['credentials'] ?? []);
        $config = (array) ($payload['config'] ?? []);
        $verified = $this->deployManager->driver($provider)->verify($credentials, $config);

        return [
            'secret' => json_encode(['credentials' => $credentials, 'config' => $config], JSON_THROW_ON_ERROR),
            'account_username' => $verified['account_label'],
            'metadata' => $verified['metadata'],
        ];
    }
}
