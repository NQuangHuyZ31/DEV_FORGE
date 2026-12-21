<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Connectors;

use RuntimeException;

/**
 * Resolves the appropriate IntegrationConnectorInterface strategy for a provider.
 */
class IntegrationConnectorManager
{
    /** @var list<IntegrationConnectorInterface> */
    private array $connectors;

    public function __construct(
        GitHubConnector $githubConnector,
        CloudStorageConnector $cloudStorageConnector,
        DeployProviderConnector $deployConnector,
    ) {
        $this->connectors = [
            $githubConnector,
            $cloudStorageConnector,
            $deployConnector,
        ];
    }

    public function resolve(string $provider): IntegrationConnectorInterface
    {
        foreach ($this->connectors as $connector) {
            if ($connector->supports($provider)) {
                return $connector;
            }
        }

        throw new RuntimeException('Unsupported integration provider.', 422);
    }
}
