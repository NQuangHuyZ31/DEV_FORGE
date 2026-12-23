<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('alert_webhooks', function (Blueprint $table): void {
            $table->json('events')->nullable()->after('notify_on_down');
        });
    }

    public function down(): void
    {
        Schema::table('alert_webhooks', function (Blueprint $table): void {
            $table->dropColumn('events');
        });
    }
};
