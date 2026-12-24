<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_connections', function (Blueprint $table): void {
            $table->decimal('temperature', 3, 2)->default(0.30)->after('model');
            $table->unsignedInteger('max_tokens')->default(2048)->after('temperature');
            $table->text('system_instruction')->nullable()->after('max_tokens');
            $table->string('task_role', 24)->default('general')->after('system_instruction');
            $table->boolean('is_fallback')->default(false)->after('is_default');
            $table->unsignedInteger('total_requests')->default(0)->after('last_tested_at');
            $table->unsignedBigInteger('total_tokens')->default(0)->after('total_requests');
            $table->unsignedInteger('last_latency_ms')->nullable()->after('total_tokens');
            $table->string('last_error', 255)->nullable()->after('last_latency_ms');
        });
    }

    public function down(): void
    {
        Schema::table('ai_connections', function (Blueprint $table): void {
            $table->dropColumn([
                'temperature',
                'max_tokens',
                'system_instruction',
                'task_role',
                'is_fallback',
                'total_requests',
                'total_tokens',
                'last_latency_ms',
                'last_error',
            ]);
        });
    }
};
