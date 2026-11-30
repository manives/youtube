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
        Schema::create('composer_landpages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('slug')->unique();
            $table->string('tagline')->nullable(); // Frase de impacto
            $table->text('bio')->nullable();
            
            // Dados Artísticos
            $table->string('emotive_tone')->nullable(); // Tom predominante
            $table->json('genres')->nullable();
            $table->json('influences')->nullable();

            // Core: Parâmetros Emocionais & Identidade
            $table->json('emotional_parameters')->nullable(); // Emoções principais, sliders de intensidade/sofisticação, estilos

            // Galeria & Branding
            $table->string('background_video_url')->nullable();
            $table->string('profile_banner')->nullable();

            // Configurações Visuais & Layout
            $table->json('visual_config')->nullable(); // Temas, cores, grid/lista

            $table->boolean('is_published')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('composer_landpages');
    }
};
