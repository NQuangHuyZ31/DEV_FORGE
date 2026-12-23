<?php

declare(strict_types=1);

namespace Modules\Integrations\Repositories\Interfaces;

use Illuminate\Support\Collection;
use Modules\Integrations\Models\AlertWebhook;
use Modules\Integrations\Models\UptimeMonitor;

interface OpsRepositoryInterface
{
    /** @return Collection<int, UptimeMonitor> */
    public function listMonitorsForUser(int $userId): Collection;

    public function findMonitorForUser(int $userId, int $id): ?UptimeMonitor;

    public function createMonitorForUser(int $userId, string $name, string $url): UptimeMonitor;

    /** @param array<string, mixed> $attributes */
    public function updateMonitor(UptimeMonitor $monitor, array $attributes): UptimeMonitor;

    public function deleteMonitorForUser(int $userId, int $id): bool;

    /** @return Collection<int, AlertWebhook> */
    public function listWebhooksForUser(int $userId): Collection;

    /** @return Collection<int, AlertWebhook> */
    public function listActiveDownWebhooksForUser(int $userId): Collection;

    public function findWebhookForUser(int $userId, int $id): ?AlertWebhook;

    /** @param array<string, mixed> $attributes */
    public function saveWebhookForUser(int $userId, ?int $id, array $attributes): AlertWebhook;

    public function deleteWebhookForUser(int $userId, int $id): bool;
}
