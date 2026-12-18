<?php

declare(strict_types=1);

namespace Modules\Integrations\Services\Connectors;

/**
 * Strategy contract for verifying and normalizing integration connection payloads.
 */
interface IntegrationConnectorInterface
{
    public function supports(string $provider): bool;

    /**
     * Validate credentials/token and return normalized data for encrypted persistence.
     *
     * @param  array<string, mixed>  $payload
     * @return array{
     *     secret: string,
     *     account_username: string|null,
     *     metadata: array<string, mixed>
     * }
     */
    public function connect(string $provider, array $payload): array;
}
