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
        return $this->queryOwnedByUser($this->model, $userId)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function findForUser(int $userId, int $presetId): ?RegexPreset
    {
        /** @var RegexPreset|null $preset */
        $preset = $this->findOwnedByUser($this->model, $userId, $presetId);

        return $preset;
    }

    public function savePreset(int $userId, array $attributes, ?int $presetId = null): RegexPreset
    {
        /** @var RegexPreset $saved */
        $saved = $this->saveOwnedByUser($this->model, $userId, $attributes, $presetId);

        return $saved;
    }

    public function deletePreset(RegexPreset $preset): void
    {
        $preset->delete();
    }
}
