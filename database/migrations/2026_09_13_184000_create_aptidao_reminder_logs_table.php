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
        Schema::create('aptidao_reminder_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->unsignedTinyInteger('template_id')->comment('ID do modelo motivacional utilizado (1 a 10)');
            $table->unsignedTinyInteger('overall_percentage')->comment('Percentual de conclusão no momento do envio');
            $table->unsignedTinyInteger('remaining_percentage')->comment('Percentual restante no momento do envio');
            $table->json('channels_sent')->nullable()->comment('Canais utilizados no envio: bell, email, push');
            $table->timestamp('sent_at')->useCurrent()->index();
            $table->timestamps();

            $table->index(['user_id', 'sent_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('aptidao_reminder_logs');
    }
};
