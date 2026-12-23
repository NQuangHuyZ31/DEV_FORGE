<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('uptime_monitors', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('url', 500);
            $table->unsignedSmallInteger('last_status_code')->nullable();
            $table->unsignedInteger('last_latency_ms')->nullable();
            $table->timestamp('ssl_expires_at')->nullable();
            $table->boolean('is_up')->nullable();
            $table->string('last_error', 255)->nullable();
            $table->timestamp('last_checked_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('alert_webhooks', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('channel', 20);
            $table->text('encrypted_target');
            $table->string('chat_id', 120)->nullable();
            $table->boolean('notify_on_down')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['user_id', 'channel']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alert_webhooks');
        Schema::dropIfExists('uptime_monitors');
    }
};
