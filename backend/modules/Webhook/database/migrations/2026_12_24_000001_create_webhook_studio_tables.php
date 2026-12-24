<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webhook_endpoints', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('token', 64)->unique();
            $table->unsignedSmallInteger('response_status')->default(200);
            $table->string('response_content_type', 120)->default('application/json');
            $table->text('response_body')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['user_id', 'id']);
        });

        Schema::create('webhook_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('endpoint_id')->constrained('webhook_endpoints')->cascadeOnDelete();
            $table->string('method', 16);
            $table->string('ip_address', 45)->nullable();
            $table->json('headers')->nullable();
            $table->json('query_params')->nullable();
            $table->longText('body')->nullable();
            $table->string('content_type', 180)->nullable();
            $table->unsignedInteger('size_bytes')->default(0);
            $table->timestamp('received_at')->useCurrent();

            $table->index(['endpoint_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_requests');
        Schema::dropIfExists('webhook_endpoints');
    }
};
