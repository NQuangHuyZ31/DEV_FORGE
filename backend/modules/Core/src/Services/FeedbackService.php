<?php

declare(strict_types=1);

namespace Modules\Core\Services;

use App\Models\User;
use Illuminate\Support\Facades\Event;
use Modules\Core\Events\SystemAlertTriggered;
use Modules\Core\Models\FeedbackTicket;
use Modules\Core\Repositories\Interfaces\FeedbackTicketRepositoryInterface;
use Throwable;

/**
 * Handles user feedback, bug reports, and support ticket submission & retrieval.
 */
class FeedbackService
{
    public function __construct(
        private readonly FeedbackTicketRepositoryInterface $tickets,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function submit(?User $user, array $data, ?string $userAgent = null): array
    {
        $contactEmail = isset($data['contact_email']) && trim((string) $data['contact_email']) !== ''
            ? trim((string) $data['contact_email'])
            : ($user?->email ?? null);

        $ticket = $this->tickets->createTicket([
            'user_id' => $user?->getKey(),
            'type' => (string) $data['type'],
            'subject' => trim((string) $data['subject']),
            'message' => trim((string) $data['message']),
            'contact_email' => $contactEmail ? mb_substr($contactEmail, 0, 180) : null,
            'page_path' => isset($data['page_path']) && trim((string) $data['page_path']) !== ''
                ? mb_substr(trim((string) $data['page_path']), 0, 255)
                : null,
            'user_agent' => $userAgent ? mb_substr($userAgent, 0, 255) : null,
            'status' => 'open',
        ]);

        $this->notifyAdmins($ticket);

        return $this->format($ticket);
    }

    /** @return list<array<string, mixed>> */
    public function listForUser(User $user): array
    {
        return $this->tickets->listForUser((int) $user->getKey())
            ->map(fn (FeedbackTicket $t): array => $this->format($t))
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    public function format(FeedbackTicket $ticket): array
    {
        $handler = $ticket->relationLoaded('repliedByUser') ? $ticket->repliedByUser : null;
        $submitter = $ticket->relationLoaded('user') ? $ticket->user : null;

        return [
            'id' => $ticket->id,
            'type' => $ticket->type,
            'subject' => $ticket->subject,
            'message' => $ticket->message,
            'contact_email' => $ticket->contact_email,
            'page_path' => $ticket->page_path,
            'status' => $ticket->status,
            'admin_reply' => $ticket->admin_reply,
            'handled_by' => $handler ? [
                'id' => $handler->id,
                'name' => $handler->name,
                'email' => $handler->email,
            ] : null,
            'submitted_by' => $submitter ? [
                'id' => $submitter->id,
                'name' => $submitter->name,
                'email' => $submitter->email,
            ] : null,
            'replied_at' => $ticket->replied_at?->toIso8601String(),
            'created_at' => $ticket->created_at?->toIso8601String(),
            'updated_at' => $ticket->updated_at?->toIso8601String(),
        ];
    }

    private function notifyAdmins(FeedbackTicket $ticket): void
    {
        try {
            $admin = $this->tickets->findFirstAdmin();
            if ($admin === null) {
                return;
            }
            $typeLabel = strtoupper($ticket->type);
            $sender = $ticket->contact_email ?: 'Guest';
            $body = "From: {$sender}\nPage: ".($ticket->page_path ?: '/')."\n\n".mb_substr($ticket->message, 0, 500);
            Event::dispatch(new SystemAlertTriggered(
                $admin,
                'feedback',
                "[{$typeLabel}] {$ticket->subject}",
                $body,
            ));
        } catch (Throwable) {
            // Best-effort alert; never block ticket submission
        }
    }
}
