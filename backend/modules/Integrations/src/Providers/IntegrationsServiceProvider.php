<?php

declare(strict_types=1);

namespace Modules\Integrations\Providers;

use Illuminate\Support\Facades\Event;
use Modules\Core\Events\SystemAlertTriggered;
use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Integrations\Listeners\DispatchWebhookAlertsListener;
use Modules\Integrations\Repositories\IntegrationRepository;
use Modules\Integrations\Repositories\Interfaces\IntegrationRepositoryInterface;
use Modules\Integrations\Repositories\Interfaces\OpsRepositoryInterface;
use Modules\Integrations\Repositories\OpsRepository;

class IntegrationsServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../../config/integrations.php', 'integrations');
        $this->app->bind(IntegrationRepositoryInterface::class, IntegrationRepository::class);
        $this->app->bind(OpsRepositoryInterface::class, OpsRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
        Event::listen(SystemAlertTriggered::class, DispatchWebhookAlertsListener::class);
    }
}
