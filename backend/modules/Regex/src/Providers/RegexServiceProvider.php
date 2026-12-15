<?php

declare(strict_types=1);

namespace Modules\Regex\Providers;

use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Regex\Repositories\Interfaces\RegexPresetRepositoryInterface;
use Modules\Regex\Repositories\RegexPresetRepository;

class RegexServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->app->bind(RegexPresetRepositoryInterface::class, RegexPresetRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
