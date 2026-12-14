<?php

declare(strict_types=1);

namespace Modules\ApiClient\Providers;

use Modules\ApiClient\Repositories\ApiCollectionRepository;
use Modules\ApiClient\Repositories\Interfaces\ApiCollectionRepositoryInterface;
use Modules\Core\Providers\ModuleServiceProvider;

class ApiClientServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ApiCollectionRepositoryInterface::class, ApiCollectionRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
