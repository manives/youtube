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
        Schema::table('music_tracks', function (Blueprint $table) {
            // Adicionar campo para armazenar IDs dos parceiros como JSON
            $table->json('partners')->nullable()->after('artist');
            
            // Manter o campo artist por compatibilidade, mas será usado apenas para casos especiais
            // ou quando não há parceiros cadastrados no projeto
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropColumn('partners');
        });
    }
};