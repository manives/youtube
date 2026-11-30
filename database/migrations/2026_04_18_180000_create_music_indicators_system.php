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
        Schema::create('music_indicators', function (Blueprint $table) {
            $table->id();
            $table->foreignId('music_track_id')->constrained()->onDelete('cascade');
            $table->json('result')->nullable();
            $table->enum('status', ['pending', 'processing', 'completed', 'failed'])->default('pending');
            $table->text('error')->nullable();
            $table->timestamps();

            $table->index(['music_track_id', 'status']);
        });

        Schema::create('music_indicator_unlocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('music_indicator_id')->constrained()->onDelete('cascade');
            $table->timestamps();

            $table->index(['user_id', 'music_indicator_id']);
        });

        // Inserir configuração padrão
        DB::table('settings')->insertOrIgnore([
            'key' => 'indicator_unlock_cost',
            'value' => '10',
            'description' => 'Custo em créditos para desbloquear a visualização dos indicadores de uma obra.',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_indicator_unlocks');
        Schema::dropIfExists('music_indicators');
    }
};
