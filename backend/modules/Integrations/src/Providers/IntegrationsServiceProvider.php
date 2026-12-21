<?php

declare(strict_types=1);

namespace Modules\Integrations\Providers;

use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Integrations\Repositories\IntegrationRepository;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;

class IntegrationsServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../../config/integrations.php', 'integrations');
        $this->app->bind(IntegrationRepositoryInterface::class, IntegrationRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
