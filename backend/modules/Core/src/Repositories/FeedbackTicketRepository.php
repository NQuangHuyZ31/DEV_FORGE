<?php

declare(strict_types=1);

namespace Modules\Core\Repositories;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Models\FeedbackTicket;
use Modules\Core\Repositories\Interfaces\FeedbackTicketRepositoryInterface;

class FeedbackTicketRepository extends BaseRepository implements FeedbackTicketRepositoryInterface
{
    public function __construct(
        FeedbackTicket $model,
        private readonly User $userModel,
    ) {
        parent::__construct($model);
    }

    public function createTicket(array $attributes): FeedbackTicket
    {
        /** @var FeedbackTicket */
        return $this->query()->create($attributes);
    }

    public function listForUser(int $userId, int $limit = 50): Collection
    {
        return $this->query()
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function findFirstAdmin(): ?User
    {
        /** @var User|null */
        return $this->userModel->newQuery()
            ->where('role', 'admin')
            ->orderBy('id')
            ->first();
    }
}
