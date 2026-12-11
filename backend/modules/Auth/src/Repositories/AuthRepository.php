<?php

declare(strict_types=1);

namespace Modules\Auth\Repositories;

use App\Models\User;
use Modules\Auth\Repositories\Interfaces\AuthRepositoryInterface;
use Modules\Core\Repositories\BaseRepository;

/**
 * Eloquent repository for user authentication queries.
 */
class AuthRepository extends BaseRepository implements AuthRepositoryInterface
{
    public function __construct(User $model)
    {
        parent::__construct($model);
    }

    public function findByEmail(string $email): ?User
    {
        /** @var User|null */
        return $this->query()->where('email', $email)->first();
    }

    public function findByGoogleId(string $googleId): ?User
    {
        /** @var User|null */
        return $this->query()->where('google_id', $googleId)->first();
    }
}
