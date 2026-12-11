<?php

declare(strict_types=1);

namespace Modules\Core\Providers;

/**
 * Service provider for the DevForge Core module package.
 */
class CoreServiceProvider extends ModuleServiceProvider
{
    /**
     * Bootstrap Core routes and dynamically discover routes for modular backend features.
     */
    public function boot(): void
    {
        $this->registerModuleRoutes(dirname(__DIR__, 2));

        self::discoverModuleRoutes($this->app, $this->app->basePath('modules'));
    }
}
