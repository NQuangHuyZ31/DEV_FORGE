<?php

declare(strict_types=1);

namespace Modules\Theme\Repositories;

use Modules\Core\Repositories\BaseRepository;
use Modules\Theme\Models\ThemeSetting;
use Modules\Theme\Repositories\Interfaces\ThemeRepositoryInterface;

class ThemeRepository extends BaseRepository implements ThemeRepositoryInterface
{
    public function __construct(ThemeSetting $model)
    {
        parent::__construct($model);
    }

    public function getCurrent(): ?ThemeSetting
    {
        /** @var ThemeSetting|null */
        return $this->query()->latest('id')->first();
    }

    public function saveCurrent(array $attributes): ThemeSetting
    {
        $existing = $this->getCurrent();
        if ($existing !== null) {
            $existing->update($attributes);

            return $existing->refresh();
        }

        /** @var ThemeSetting */
        return $this->create($attributes);
    }
}
