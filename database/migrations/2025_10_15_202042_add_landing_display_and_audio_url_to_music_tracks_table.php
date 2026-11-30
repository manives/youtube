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
            // Adicionar campo para controlar se a música aparece na landing page
            if (!Schema::hasColumn('music_tracks', 'show_on_landing')) {
                $table->boolean('show_on_landing')->default(false)->after('is_featured');
            }
            
            // Adicionar campo para URL do áudio
            if (!Schema::hasColumn('music_tracks', 'audio_url')) {
                $table->string('audio_url')->nullable()->after('file_path');
            }
        });
        
        // Criar tabela de relacionamento many-to-many entre músicas e categorias
        if (!Schema::hasTable('music_track_categories')) {
            Schema::create('music_track_categories', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('music_track_id');
                $table->unsignedBigInteger('music_category_id');
                $table->timestamps();
                
                // Índices únicos para evitar duplicatas
                $table->unique(['music_track_id', 'music_category_id']);
                
                // Foreign keys
                $table->foreign('music_track_id')->references('id')->on('music_tracks')->onDelete('cascade');
                $table->foreign('music_category_id')->references('id')->on('music_categories')->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_track_categories');
        
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropColumn(['show_on_landing', 'audio_url']);
        });
    }
};