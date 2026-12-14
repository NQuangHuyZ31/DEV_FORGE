<?php

declare(strict_types=1);

namespace Modules\Theme\Providers;

use Illuminate\Support\ServiceProvider;
use Modules\Theme\Repositories\Interfaces\ThemeRepositoryInterface;
use Modules\Theme\Repositories\ThemeRepository;

class ThemeServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ThemeRepositoryInterface::class, ThemeRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
