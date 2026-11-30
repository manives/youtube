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
        Schema::create('project_music_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
            $table->foreignId('music_category_id')->constrained('music_categories')->onDelete('cascade');
            $table->boolean('is_active')->default(true); // Se a categoria está ativa para este projeto
            $table->unsignedInteger('sort_order')->default(0); // Ordem de exibição na galeria
            $table->boolean('show_in_gallery')->default(true); // Se deve aparecer na galeria musical
            $table->timestamps();

            // Evitar duplicatas
            $table->unique(['project_id', 'music_category_id']);
            
            // Índices para performance
            $table->index(['project_id', 'is_active']);
            $table->index(['project_id', 'show_in_gallery']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_music_categories');
    }
};