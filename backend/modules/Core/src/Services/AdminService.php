<?php

declare(strict_types=1);

namespace Modules\Core\Services;

use App\Models\User;
use Modules\Core\Models\AuditLog;
use Modules\Core\Models\FeedbackTicket;
use Modules\Core\Repositories\Interfaces\AdminUserRepositoryInterface;
use Modules\Core\Repositories\Interfaces\AuditLogRepositoryInterface;
use Modules\Core\Repositories\Interfaces\FeedbackTicketRepositoryInterface;
use Modules\Core\Repositories\Interfaces\ToolUsageRepositoryInterface;
use RuntimeException;

/**
 * Provides administrative analytics, feedback moderation, audit log, and user overview.
 */
class AdminService
{
    public function __construct(
        private readonly AdminUserRepositoryInterface $users,
        private readonly FeedbackTicketRepositoryInterface $tickets,
        private readonly ToolUsageRepositoryInterface $toolUsage,
        private readonly AuditLogRepositoryInterface $auditLogs,
        private readonly FeedbackService $feedbackService,
        private readonly TelemetryService $telemetry,
    ) {}

    /** @return array<string, mixed> */
    public function overview(): array
    {
        $since7d = now()->subDays(7);
        $since30d = now()->subDays(30);

        return [
            'total_users' => $this->users->countAll(),
            'new_users_7d' => $this->users->countCreatedSince($since7d),
            'tool_events_7d' => $this->toolUsage->countSince($since7d),
            'open_tickets' => $this->tickets->countOpen(),
            'top_tools' => $this->toolUsage->topTools($since30d, 10),
            'events_by_type' => $this->toolUsage->eventBreakdown($since30d, 10),
        ];
    }

    /** @return list<array<string, mixed>> */
    public function listTickets(?string $status = null, ?string $type = null): array
    {
        return $this->tickets->listAll($status, $type, 100)
            ->map(fn (FeedbackTicket $t): array => $this->feedbackService->format($t))
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    public function replyTicket(User $admin, int $ticketId, string $status, ?string $reply, ?string $ip): array
    {
        $cleanReply = $reply !== null && trim($reply) !== '' ? trim($reply) : null;
        $updated = $this->tickets->replyTicket($ticketId, $status, $cleanReply, (int) $admin->getKey());
        if ($updated === null) {
            throw new RuntimeException('Feedback ticket not found.', 404);
        }

        $this->telemetry->recordAudit($admin, 'feedback.replied', "ticket:{$ticketId}", $ip, [
            'status' => $status,
        ]);

        return $this->feedbackService->format($updated);
    }

    /** @return list<array<string, mixed>> */
    public function listAuditLogs(?string $action = null): array
    {
        return $this->auditLogs->listRecent($action, 100)
            ->map(fn (AuditLog $log): array => [
                'id' => $log->id,
                'user_id' => $log->user_id,
                'actor_email' => $log->actor_email,
                'action' => $log->action,
                'target' => $log->target,
                'ip_address' => $log->ip_address,
                'metadata' => $log->metadata,
                'created_at' => $log->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }

    /** @return list<array<string, mixed>> */
    public function listUsers(?string $search = null): array
    {
        return $this->users->listUsers($search, 100)
            ->map(fn (User $u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role ?? 'user',
                'two_factor_enabled' => (bool) ($u->two_factor_enabled ?? false),
                'created_at' => $u->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }
}
