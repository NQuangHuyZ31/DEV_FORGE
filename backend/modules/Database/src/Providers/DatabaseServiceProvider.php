<?php

declare(strict_types=1);

namespace Modules\Database\Providers;

use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Database\Repositories\DatabaseConnectionRepository;
use Modules\Database\Repositories\Interfaces\DatabaseConnectionRepositoryInterface;

class DatabaseServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->app->bind(DatabaseConnectionRepositoryInterface::class, DatabaseConnectionRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
