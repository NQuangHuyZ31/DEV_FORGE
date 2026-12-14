<?php

declare(strict_types=1);

namespace Modules\Theme\Repositories\Interfaces;

use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;
use Modules\Theme\Models\ThemeSetting;

interface ThemeRepositoryInterface extends BaseRepositoryInterface
{
    public function getCurrent(): ?ThemeSetting;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function saveCurrent(array $attributes): ThemeSetting;
}
