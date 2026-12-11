<?php

declare(strict_types=1);

namespace Modules\Core\Providers;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use WeakMap;

/**
 * Base service provider for DevForge backend modules with standardized route registration.
 */
abstract class ModuleServiceProvider extends ServiceProvider
{
    /**
     * Tracks loaded module directories per Application instance to prevent duplicate registration
     * while remaining safe across isolated test application boots.
     *
     * @var WeakMap<Application, array<string, true>>|null
     */
    private static ?WeakMap $loadedByApp = null;

    /**
     * Register API and web route files for a module directory if they exist.
     */
    protected function registerModuleRoutes(string $modulePath, string $apiPrefix = 'api'): void
    {
        self::loadRoutesForDirectory($this->app, $modulePath, $apiPrefix);
    }

    /**
     * Dynamically discover and load route files from all module directories under the given root.
     */
    public static function discoverModuleRoutes(
        Application $app,
        string $modulesRoot,
        string $apiPrefix = 'api'
    ): void {
        if (! is_dir($modulesRoot)) {
            return;
        }

        $directories = glob($modulesRoot.DIRECTORY_SEPARATOR.'*', GLOB_ONLYDIR);
        if ($directories === false) {
            return;
        }

        sort($directories);

        foreach ($directories as $moduleDir) {
            self::loadRoutesForDirectory($app, $moduleDir, $apiPrefix);
        }
    }

    private static function loadRoutesForDirectory(
        Application $app,
        string $modulePath,
        string $apiPrefix
    ): void {
        self::$loadedByApp ??= new WeakMap();

        $loaded = self::$loadedByApp[$app] ?? [];
        $resolved = realpath($modulePath) ?: $modulePath;
        $normalized = strtolower(rtrim(str_replace('\\', '/', $resolved), '/'));

        if (isset($loaded[$normalized])) {
            return;
        }

        $loaded[$normalized] = true;
        self::$loadedByApp[$app] = $loaded;

        $didLoad = false;

        $apiRoutes = $resolved.DIRECTORY_SEPARATOR.'routes'.DIRECTORY_SEPARATOR.'api.php';
        if (is_file($apiRoutes)) {
            Route::middleware('api')
                ->prefix($apiPrefix)
                ->group($apiRoutes);
            $didLoad = true;
        }

        $webRoutes = $resolved.DIRECTORY_SEPARATOR.'routes'.DIRECTORY_SEPARATOR.'web.php';
        if (is_file($webRoutes)) {
            Route::middleware('web')
                ->group($webRoutes);
            $didLoad = true;
        }

        if ($didLoad) {
            Route::getRoutes()->refreshNameLookups();
        }
    }
}
