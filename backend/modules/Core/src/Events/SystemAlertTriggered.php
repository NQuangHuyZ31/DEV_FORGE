<?php

declare(strict_types=1);

namespace Modules\Core\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Domain event dispatched by any module to emit user-facing operational alerts.
 */
class SystemAlertTriggered
{
    use Dispatchable;

    public function __construct(
        public readonly User $user,
        public readonly string $category,
        public readonly string $title,
        public readonly string $message,
    ) {}
}
