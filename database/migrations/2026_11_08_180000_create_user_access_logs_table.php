<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_access_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->index();
            $table->string('session_id', 100)->nullable()->index();
            $table->string('method', 10)->default('GET');
            $table->string('path', 500)->index();
            $table->text('url');
            $table->string('route_name', 255)->nullable()->index();
            $table->string('page_title', 255)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->string('device_type', 20)->nullable()->index(); // desktop, mobile, tablet
            $table->string('browser', 50)->nullable();
            $table->string('platform', 50)->nullable(); // Windows, Mac, iOS, Android, Linux
            $table->text('referer')->nullable();
            $table->unsignedSmallInteger('response_status')->default(200);
            $table->unsignedInteger('duration_ms')->nullable();
            $table->timestamp('created_at')->nullable()->index();

            // Índices compostos para filtros de alto desempenho
            $table->index(['user_id', 'created_at']);
            $table->index(['path', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_access_logs');
    }
};
