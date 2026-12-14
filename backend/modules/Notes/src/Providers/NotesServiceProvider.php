<?php

declare(strict_types=1);

namespace Modules\Notes\Providers;

use Modules\Core\Providers\ModuleServiceProvider;
use Modules\Notes\Repositories\Interfaces\NotesRepositoryInterface;
use Modules\Notes\Repositories\NotesRepository;

class NotesServiceProvider extends ModuleServiceProvider
{
    public function register(): void
    {
        $this->app->bind(NotesRepositoryInterface::class, NotesRepository::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../../database/migrations');
    }
}
