<?php

declare(strict_types=1);

namespace Modules\Integrations\Repositories;

use Illuminate\Support\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Integrations\Models\AlertWebhook;
use Modules\Integrations\Models\UptimeMonitor;
use Modules\Integrations\Repositories\Interfaces\OpsRepositoryInterface;

class OpsRepository extends BaseRepository implements OpsRepositoryInterface
{
    public function __construct(
        UptimeMonitor $monitorModel,
        private readonly AlertWebhook $webhookModel,
    ) {
        parent::__construct($monitorModel);
    }

    public function listMonitorsForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->model, $userId)->orderByDesc('id')->get();
    }

    public function findMonitorForUser(int $userId, int $id): ?UptimeMonitor
    {
        /** @var UptimeMonitor|null $record */
        $record = $this->queryOwnedByUser($this->model, $userId)->where('id', $id)->first();
        return $record;
    }

    public function createMonitorForUser(int $userId, string $name, string $url): UptimeMonitor
    {
        /** @var UptimeMonitor $record */
        $record = $this->query()->create(['user_id' => $userId, 'name' => $name, 'url' => $url]);
        return $record;
    }

    public function updateMonitor(UptimeMonitor $monitor, array $attributes): UptimeMonitor
    {
        $monitor->update($attributes);
        return $monitor->fresh() ?? $monitor;
    }

    public function deleteMonitorForUser(int $userId, int $id): bool
    {
        return $this->queryOwnedByUser($this->model, $userId)->where('id', $id)->delete() > 0;
    }

    public function listWebhooksForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->webhookModel, $userId)->orderByDesc('id')->get();
    }

    public function listActiveDownWebhooksForUser(int $userId): Collection
    {
        return $this->queryOwnedByUser($this->webhookModel, $userId)
            ->where('is_active', true)
            ->where('notify_on_down', true)
            ->get();
    }

    public function findWebhookForUser(int $userId, int $id): ?AlertWebhook
    {
        /** @var AlertWebhook|null $record */
        $record = $this->queryOwnedByUser($this->webhookModel, $userId)->where('id', $id)->first();
        return $record;
    }

    public function saveWebhookForUser(int $userId, ?int $id, array $attributes): AlertWebhook
    {
        if ($id !== null) {
            /** @var AlertWebhook $existing */
            $existing = $this->queryOwnedByUser($this->webhookModel, $userId)->where('id', $id)->firstOrFail();
            $existing->fill($attributes);
            $existing->save();
            return $existing;
        }

        /** @var AlertWebhook $created */
        $created = $this->webhookModel->newQuery()->create(['user_id' => $userId, ...$attributes]);
        return $created;
    }

    public function deleteWebhookForUser(int $userId, int $id): bool
    {
        return $this->queryOwnedByUser($this->webhookModel, $userId)->where('id', $id)->delete() > 0;
    }
}
