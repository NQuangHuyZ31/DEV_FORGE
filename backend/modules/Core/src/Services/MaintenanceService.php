<?php

declare(strict_types=1);

namespace Modules\Core\Services;

use App\Models\User;
use Illuminate\Support\Carbon;
use Modules\Core\Models\MaintenanceSetting;
use Throwable;

/**
 * Manages global website maintenance state with fail-open safety.
 */
class MaintenanceService
{
    /**
     * @return array{
     *     enabled: bool,
     *     title: string|null,
     *     message: string|null,
     *     estimated_end_at: string|null,
     *     allow_admin_bypass: bool
     * }
     */
    public function getCurrentSettings(): array
    {
        try {
            $record = MaintenanceSetting::query()->orderByDesc('id')->first();
        } catch (Throwable) {
            return $this->defaults();
        }

        if ($record === null) {
            return $this->defaults();
        }

        return [
            'enabled' => (bool) $record->enabled,
            'title' => $record->title,
            'message' => $record->message,
            'estimated_end_at' => $record->estimated_end_at?->toIso8601String(),
            'allow_admin_bypass' => (bool) $record->allow_admin_bypass,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{
     *     enabled: bool,
     *     title: string|null,
     *     message: string|null,
     *     estimated_end_at: string|null,
     *     allow_admin_bypass: bool
     * }
     */
    public function updateSettings(User $admin, array $data): array
    {
        $record = MaintenanceSetting::query()->orderByDesc('id')->first() ?? new MaintenanceSetting;
        $record->fill([
            'enabled' => (bool) ($data['enabled'] ?? false),
            'title' => isset($data['title']) && trim((string) $data['title']) !== '' ? trim((string) $data['title']) : null,
            'message' => isset($data['message']) && trim((string) $data['message']) !== '' ? trim((string) $data['message']) : null,
            'estimated_end_at' => isset($data['estimated_end_at']) && $data['estimated_end_at'] !== ''
                ? Carbon::parse((string) $data['estimated_end_at'])
                : null,
            'allow_admin_bypass' => (bool) ($data['allow_admin_bypass'] ?? true),
            'updated_by' => $admin->getKey(),
        ]);
        $record->save();

        return [
            'enabled' => (bool) $record->enabled,
            'title' => $record->title,
            'message' => $record->message,
            'estimated_end_at' => $record->estimated_end_at?->toIso8601String(),
            'allow_admin_bypass' => (bool) $record->allow_admin_bypass,
        ];
    }

    /** @return array{enabled: bool, title: null, message: null, estimated_end_at: null, allow_admin_bypass: bool} */
    private function defaults(): array
    {
        return [
            'enabled' => false,
            'title' => null,
            'message' => null,
            'estimated_end_at' => null,
            'allow_admin_bypass' => true,
        ];
    }
}
