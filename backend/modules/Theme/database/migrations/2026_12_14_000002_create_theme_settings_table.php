<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('theme_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('active_theme', 32)->default('default');
            $table->boolean('effects_enabled')->default(true);
            $table->boolean('click_burst')->default(true);
            $table->boolean('cursor_trail')->default(true);
            $table->boolean('card_spotlight')->default(true);
            $table->boolean('ambient_particles')->default(true);
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('theme_settings');
    }
};
