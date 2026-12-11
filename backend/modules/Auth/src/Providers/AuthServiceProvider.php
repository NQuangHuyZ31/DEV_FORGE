<?php

declare(strict_types=1);

namespace Modules\Auth\Providers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Modules\Auth\Repositories\AuthRepository;
use Modules\Auth\Repositories\Interfaces\AuthRepositoryInterface;
use Modules\Auth\Services\JwtTokenService;

/**
 * Service provider for the DevForge Auth module package.
 */
class AuthServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../../config/auth_module.php', 'auth_module');

        $this->app->bind(AuthRepositoryInterface::class, AuthRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');

        Auth::viaRequest('jwt', function (Request $request): ?User {
            $token = $request->bearerToken();
            if (! is_string($token) || $token === '') {
                return null;
            }

            /** @var JwtTokenService $jwt */
            $jwt = app(JwtTokenService::class);
            $claims = $jwt->verifyToken($token, 'access');
            if ($claims === null || ! isset($claims['sub'])) {
                return null;
            }

            /** @var AuthRepositoryInterface $repo */
            $repo = app(AuthRepositoryInterface::class);

            return $repo->find((int) $claims['sub']);
        });

        Route::middleware('api')
            ->prefix('api')
            ->group(__DIR__.'/../../routes/api.php');
    }
}
