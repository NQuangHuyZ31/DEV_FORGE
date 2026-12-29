<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tool_usage_events', function (Blueprint $table): void {
            $table->string('tool_id', 64)->nullable()->change();
            $table->string('path', 255)->nullable()->change();
            $table->string('event_name', 64)->default('tool.opened')->after('user_id');
            $table->string('category', 32)->default('navigation')->after('event_name');
            $table->string('target', 120)->nullable()->after('category');
            $table->json('properties')->nullable()->after('path');

            $table->index(['event_name', 'created_at']);
            $table->index(['category', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('tool_usage_events', function (Blueprint $table): void {
            $table->dropIndex(['event_name', 'created_at']);
            $table->dropIndex(['category', 'created_at']);
            $table->dropColumn(['event_name', 'category', 'target', 'properties']);
        });
    }
};
