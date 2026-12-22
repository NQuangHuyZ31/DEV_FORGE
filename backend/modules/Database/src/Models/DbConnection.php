<?php

declare(strict_types=1);

namespace Modules\Database\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $driver
 * @property string $host
 * @property int $port
 * @property string $database_name
 * @property string $username
 * @property string $encrypted_password
 * @property string $ssl_mode
 */
class DbConnection extends Model
{
    protected $table = 'db_connections';

    protected $fillable = [
        'user_id',
        'name',
        'driver',
        'host',
        'port',
        'database_name',
        'username',
        'encrypted_password',
        'ssl_mode',
    ];

    protected $hidden = [
        'encrypted_password',
    ];
}
