<?php

declare(strict_types=1);

namespace Modules\Notes\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class NoteFolder extends Model
{
    use SoftDeletes;

    protected $table = 'note_folders';

    protected $fillable = [
        'user_id',
        'name',
    ];

    /**
     * @return HasMany<Note, $this>
     */
    public function notes(): HasMany
    {
        return $this->hasMany(Note::class, 'folder_id');
    }
}
