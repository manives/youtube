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
            // Adicionar campo para compositores (JSON)
            $table->json('composers')->nullable()->after('artist');
            
            // Adicionar campo para letra da música
            $table->text('lyrics')->nullable()->after('description');
            
            // Adicionar campo para capa da música
            $table->string('cover_image')->nullable()->after('file_path');
            
            // Adicionar campo para arquivo de áudio (substitui audio_url)
            $table->string('audio_file')->nullable()->after('file_path');
            
            // Remover campo audio_url se existir
            if (Schema::hasColumn('music_tracks', 'audio_url')) {
                $table->dropColumn('audio_url');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropColumn(['composers', 'lyrics', 'cover_image', 'audio_file']);
            
            // Restaurar audio_url se necessário
            if (!Schema::hasColumn('music_tracks', 'audio_url')) {
                $table->string('audio_url')->nullable()->after('file_path');
            }
        });
    }
};