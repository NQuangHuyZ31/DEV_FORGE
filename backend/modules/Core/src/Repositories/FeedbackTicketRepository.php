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
        return $this->query(['repliedByUser:id,name,email'])
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function listAll(?string $status = null, ?string $type = null, int $limit = 50): Collection
    {
        return $this->query(['user:id,name,email', 'repliedByUser:id,name,email'])
            ->when($status !== null && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($type !== null && $type !== '', fn ($q) => $q->where('type', $type))
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function countOpen(): int
    {
        return $this->query()->whereIn('status', ['open', 'in_progress'])->count();
    }

    public function replyTicket(int $id, string $status, ?string $adminReply, int $adminId): ?FeedbackTicket
    {
        /** @var FeedbackTicket|null $ticket */
        $ticket = $this->find($id);
        if ($ticket === null) {
            return null;
        }

        $ticket->status = $status;
        $ticket->replied_by = $adminId;
        if ($adminReply !== null) {
            $ticket->admin_reply = $adminReply;
            $ticket->replied_at = now();
        }
        $ticket->save();

        return $ticket->load(['user:id,name,email', 'repliedByUser:id,name,email']);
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
