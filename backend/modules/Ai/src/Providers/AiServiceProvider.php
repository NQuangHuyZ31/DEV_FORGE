<?php

declare(strict_types=1);

namespace Modules\Ai\Providers;

use Modules\Ai\Repositories\AiRepository;
use Modules\Ai\Repositories\Interfaces\AiRepositoryInterface;
use Modules\Core\Providers\ModuleServiceProvider;

class AiServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../../config/ai.php', 'ai');
        $this->app->bind(AiRepositoryInterface::class, AiRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
