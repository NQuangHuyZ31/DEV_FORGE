<?php

declare(strict_types=1);

namespace Modules\Webhook\Repositories\Interfaces;

use Illuminate\Support\Collection;
use Modules\Webhook\Models\WebhookEndpoint;
use Modules\Webhook\Models\WebhookRequest;

interface WebhookRepositoryInterface
{
    /** @return Collection<int, WebhookEndpoint> */
    public function listEndpointsForUser(int $userId): Collection;

    public function countEndpointsForUser(int $userId): int;

    public function findEndpointForUser(int $userId, int $endpointId): ?WebhookEndpoint;

    public function findActiveEndpointByToken(string $token): ?WebhookEndpoint;

    /** @param array<string, mixed> $attributes */
    public function createEndpointForUser(int $userId, array $attributes): WebhookEndpoint;

    /** @param array<string, mixed> $attributes */
    public function updateEndpoint(WebhookEndpoint $endpoint, array $attributes): WebhookEndpoint;

    public function deleteEndpointForUser(int $userId, int $endpointId): bool;

    /** @return Collection<int, WebhookRequest> */
    public function listRequestsForEndpoint(int $endpointId, int $limit = 50): Collection;

    public function findRequestForEndpoint(int $endpointId, int $requestId): ?WebhookRequest;

    /** @param array<string, mixed> $attributes */
    public function createRequestForEndpoint(int $endpointId, array $attributes): WebhookRequest;

    public function pruneOldRequests(int $endpointId, int $keep = 100): void;

    public function clearRequestsForEndpoint(int $endpointId): int;

    public function deleteRequestForEndpoint(int $endpointId, int $requestId): bool;
}
