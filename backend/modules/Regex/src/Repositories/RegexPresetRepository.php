<?php

declare(strict_types=1);

namespace Modules\Regex\Repositories;

use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Repositories\BaseRepository;
use Modules\Regex\Models\RegexPreset;
use Modules\Regex\Repositories\Interfaces\RegexPresetRepositoryInterface;

class RegexPresetRepository extends BaseRepository implements RegexPresetRepositoryInterface
{
    public function __construct(RegexPreset $model)
    {
        parent::__construct($model);
    }

    public function getForUser(int $userId): Collection
    {
        return RegexPreset::query()
            ->where('user_id', $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findForUser(int $userId, int $presetId): ?RegexPreset
    {
        return RegexPreset::query()
            ->where('user_id', $userId)
            ->where('id', $presetId)
            ->first();
    }

    public function savePreset(int $userId, array $attributes, ?int $presetId = null): RegexPreset
    {
        if ($presetId !== null) {
            $existing = $this->findForUser($userId, $presetId);
            if ($existing instanceof RegexPreset) {
                $existing->update($attributes);

                return $existing->refresh();
            }
        }

        return RegexPreset::query()->create([...$attributes, 'user_id' => $userId]);
    }

    public function deletePreset(RegexPreset $preset): void
    {
        $preset->delete();
    }
}
