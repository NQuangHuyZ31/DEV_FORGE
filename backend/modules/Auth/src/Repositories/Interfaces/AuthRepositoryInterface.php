<?php

declare(strict_types=1);

namespace Modules\Auth\Repositories\Interfaces;

use App\Models\User;
use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

/**
 * Repository contract for user authentication persistence.
 */
interface AuthRepositoryInterface extends BaseRepositoryInterface
{
    public function findByEmail(string $email): ?User;

    public function findByGoogleId(string $googleId): ?User;
}
