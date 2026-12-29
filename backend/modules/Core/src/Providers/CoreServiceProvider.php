<?php

declare(strict_types=1);

namespace Modules\Core\Providers;

use Illuminate\Support\Facades\Route;
use Modules\Core\Http\Controllers\DynamicRouteController;
use Modules\Core\Repositories\AdminUserRepository;
use Modules\Core\Repositories\AuditLogRepository;
use Modules\Core\Repositories\FeedbackTicketRepository;
use Modules\Core\Repositories\Interfaces\AdminUserRepositoryInterface;
use Modules\Core\Repositories\Interfaces\AuditLogRepositoryInterface;
use Modules\Core\Repositories\Interfaces\FeedbackTicketRepositoryInterface;
use Modules\Core\Repositories\Interfaces\ToolUsageRepositoryInterface;
use Modules\Core\Repositories\ToolUsageRepository;

/**
 * Service provider for the DevForge Core module package.
 */
class CoreServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../../config/telemetry.php', 'telemetry');
        $this->app->bind(FeedbackTicketRepositoryInterface::class, FeedbackTicketRepository::class);
        $this->app->bind(ToolUsageRepositoryInterface::class, ToolUsageRepository::class);
        $this->app->bind(AuditLogRepositoryInterface::class, AuditLogRepository::class);
        $this->app->bind(AdminUserRepositoryInterface::class, AdminUserRepository::class);
    }
    /**
     * Bootstrap Core routes, discover module routes, and register dynamic module routing fallback.
     */
    public function boot(): void
    {
        $this->loadMigrationsFrom(dirname(__DIR__, 2).'/database/migrations');

        $this->registerModuleRoutes(dirname(__DIR__, 2));

        self::discoverModuleRoutes($this->app, $this->app->basePath('modules'));

        Route::middleware('api')
            ->prefix('api')
            ->any('/{module}/{controller}/{action?}/{params?}', DynamicRouteController::class)
            ->where('params', '.*')
            ->name('api.dynamic');
    }
}
