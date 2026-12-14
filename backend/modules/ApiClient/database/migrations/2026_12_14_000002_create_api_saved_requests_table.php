<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('api_saved_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('folder_id')->constrained('api_folders')->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('method', 16)->default('GET');
            $table->text('url');
            $table->json('payload')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'folder_id', 'deleted_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('api_saved_requests');
    }
};
