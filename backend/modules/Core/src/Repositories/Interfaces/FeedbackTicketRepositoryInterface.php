<?php

declare(strict_types=1);

namespace Modules\Core\Repositories\Interfaces;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Modules\Core\Models\FeedbackTicket;

interface FeedbackTicketRepositoryInterface extends BaseRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createTicket(array $attributes): FeedbackTicket;

    /**
     * @return Collection<int, FeedbackTicket>
     */
    public function listForUser(int $userId, int $limit = 50): Collection;

    public function findFirstAdmin(): ?User;
}
