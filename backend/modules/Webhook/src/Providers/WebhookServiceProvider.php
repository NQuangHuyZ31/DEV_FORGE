<?php

declare(strict_types=1);

namespace Modules\Webhook\Providers;

use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Webhook\Repositories\Interfaces\WebhookRepositoryInterface;
use Modules\Webhook\Repositories\WebhookRepository;

class WebhookServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->app->bind(WebhookRepositoryInterface::class, WebhookRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
