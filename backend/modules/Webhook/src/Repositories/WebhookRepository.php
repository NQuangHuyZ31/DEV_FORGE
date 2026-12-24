<?php

declare(strict_types=1);

namespace Modules\Webhook\Repositories;

use Illuminate\Support\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Webhook\Models\WebhookEndpoint;
use Modules\Webhook\Models\WebhookRequest;
use Modules\Webhook\Repositories\Interfaces\WebhookRepositoryInterface;

class WebhookRepository extends BaseRepository implements WebhookRepositoryInterface
{
    public function __construct(
        WebhookEndpoint $endpointModel,
        private readonly WebhookRequest $requestModel,
    ) {
        parent::__construct($endpointModel);
    }

    public function listEndpointsForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)
            ->withCount('requests')
            ->orderByDesc('id')
            ->get();
    }

    public function countEndpointsForUser(int $userId): int
    {
        return $this->queryOwnedByUser($this->model, $userId)->count();
    }

    public function findEndpointForUser(int $userId, int $endpointId): ?WebhookEndpoint
    {
        /** @var WebhookEndpoint|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)->where('id', $endpointId)->first();

        return $record;
    }

    public function findActiveEndpointByToken(string $token): ?WebhookEndpoint
    {
        /** @var WebhookEndpoint|null $record */
        $record = $this->query()->where('token', $token)->where('is_active', true)->first();

        return $record;
    }

    public function createEndpointForUser(int $userId, array $attributes): WebhookEndpoint
    {
        /** @var WebhookEndpoint $record */
        $record = $this->query()->create([
            ...$attributes,
            'user_id' => $userId,
        ]);

        return $record;
    }

    public function updateEndpoint(WebhookEndpoint $endpoint, array $attributes): WebhookEndpoint
    {
        $endpoint->update($attributes);

        return $endpoint->fresh() ?? $endpoint;
    }

    public function deleteEndpointForUser(int $userId, int $endpointId): bool
    {
        return $this->queryOwnedByUser($this->model, $userId)->where('id', $endpointId)->delete() > 0;
    }

    public function listRequestsForEndpoint(int $endpointId, int $limit = 50): Collection
    {
        return $this->requestModel->newQuery()
            ->where('endpoint_id', $endpointId)
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function findRequestForEndpoint(int $endpointId, int $requestId): ?WebhookRequest
    {
        /** @var WebhookRequest|null $record */
        $record = $this->requestModel->newQuery()
            ->where('endpoint_id', $endpointId)
            ->where('id', $requestId)
            ->first();

        return $record;
    }

    public function createRequestForEndpoint(int $endpointId, array $attributes): WebhookRequest
    {
        /** @var WebhookRequest $record */
        $record = $this->requestModel->newQuery()->create([
            ...$attributes,
            'endpoint_id' => $endpointId,
        ]);

        return $record;
    }

    public function pruneOldRequests(int $endpointId, int $keep = 100): void
    {
        $cutoffId = $this->requestModel->newQuery()
            ->where('endpoint_id', $endpointId)
            ->orderByDesc('id')
            ->skip($keep)
            ->value('id');

        if ($cutoffId !== null) {
            $this->requestModel->newQuery()
                ->where('endpoint_id', $endpointId)
                ->where('id', '<=', (int) $cutoffId)
                ->delete();
        }
    }

    public function clearRequestsForEndpoint(int $endpointId): int
    {
        return $this->requestModel->newQuery()->where('endpoint_id', $endpointId)->delete();
    }

    public function deleteRequestForEndpoint(int $endpointId, int $requestId): bool
    {
        return $this->requestModel->newQuery()
            ->where('endpoint_id', $endpointId)
            ->where('id', $requestId)
            ->delete() > 0;
    }
}
