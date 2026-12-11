<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Modules\Core\Providers\ModuleServiceProvider;
use Tests\TestCase;

class ModuleRouteLoadingTest extends TestCase
{
    public function test_core_module_routes_are_loaded_with_api_prefix(): void
    {
        $route = Route::getRoutes()->getByName('api.health');

        $this->assertNotNull($route);
        $this->assertSame('api/health', $route->uri());
        $this->assertContains('api', $route->gatherMiddleware());
    }

    public function test_dynamic_module_route_discovery_loads_api_and_web_routes_without_duplication(): void
    {
        $tempRoot = storage_path('framework/testing/temp-modules-'.uniqid('', true));
        $routesDir = $tempRoot.DIRECTORY_SEPARATOR.'SampleTool'.DIRECTORY_SEPARATOR.'routes';
        File::ensureDirectoryExists($routesDir);

        File::put($routesDir.DIRECTORY_SEPARATOR.'api.php', <<<'PHP'
<?php
use Illuminate\Support\Facades\Route;
Route::get('/sample-tool/ping', fn () => response()->json(['pong' => true]))->name('api.sample-tool.ping');
PHP);

        File::put($routesDir.DIRECTORY_SEPARATOR.'web.php', <<<'PHP'
<?php
use Illuminate\Support\Facades\Route;
Route::get('/sample-tool-web', fn () => 'ok')->name('web.sample-tool');
PHP);

        try {
            ModuleServiceProvider::discoverModuleRoutes($this->app, $tempRoot);
            ModuleServiceProvider::discoverModuleRoutes($this->app, $tempRoot);

            $apiRoute = Route::getRoutes()->getByName('api.sample-tool.ping');
            $webRoute = Route::getRoutes()->getByName('web.sample-tool');

            $this->assertNotNull($apiRoute);
            $this->assertSame('api/sample-tool/ping', $apiRoute->uri());
            $this->assertContains('api', $apiRoute->gatherMiddleware());

            $this->assertNotNull($webRoute);
            $this->assertSame('sample-tool-web', $webRoute->uri());
            $this->assertContains('web', $webRoute->gatherMiddleware());
        } finally {
            File::deleteDirectory($tempRoot);
        }
    }
}
