<?php

declare(strict_types=1);

namespace Modules\Regex\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RegexPreset extends Model
{
    use SoftDeletes;

    protected $table = 'regex_presets';

    protected $fillable = [
        'user_id',
        'name',
        'category',
        'pattern',
        'flags',
        'description',
        'sample_text',
    ];
}
