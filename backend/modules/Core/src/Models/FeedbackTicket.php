<?php

declare(strict_types=1);

namespace Modules\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Stores user-submitted bug reports, feature requests, and support tickets.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string $type
 * @property string $subject
 * @property string $message
 * @property string|null $contact_email
 * @property string|null $page_path
 * @property string|null $user_agent
 * @property string $status
 * @property string|null $admin_reply
 * @property int|null $replied_by
 * @property \Illuminate\Support\Carbon|null $replied_at
 */
class FeedbackTicket extends Model
{
    protected $table = 'feedback_tickets';

    protected $fillable = [
        'user_id',
        'type',
        'subject',
        'message',
        'contact_email',
        'page_path',
        'user_agent',
        'status',
        'admin_reply',
        'replied_by',
        'replied_at',
    ];

    protected function casts(): array
    {
        return [
            'replied_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function repliedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'replied_by');
    }
}
