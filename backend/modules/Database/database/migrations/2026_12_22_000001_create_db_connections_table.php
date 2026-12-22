<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('db_connections', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('driver', 16); // mysql | pgsql
            $table->string('host', 255);
            $table->unsignedInteger('port');
            $table->string('database_name', 120);
            $table->string('username', 120);
            $table->text('encrypted_password');
            $table->string('ssl_mode', 24)->default('prefer'); // disable | prefer | require
            $table->timestamps();

            $table->index(['user_id', 'updated_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('db_connections');
    }
};
