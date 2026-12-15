<?php

declare(strict_types=1);

namespace Modules\Regex\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
use Modules\Regex\Models\RegexPreset;

interface RegexPresetRepositoryInterface
{
    /**
     * @return Collection<int, RegexPreset>
     */
    public function getForUser(int $userId): Collection;

    public function findForUser(int $userId, int $presetId): ?RegexPreset;

    /**
     * @param array<string, mixed> $attributes
     */
    public function savePreset(int $userId, array $attributes, ?int $presetId = null): RegexPreset;

    public function deletePreset(RegexPreset $preset): void;
}
