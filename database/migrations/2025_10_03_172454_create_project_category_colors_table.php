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
        Schema::create('project_category_colors', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('project_id'); // Projeto
            $table->unsignedBigInteger('category_id'); // Categoria musical
            $table->string('icon_color')->default('#ffffff'); // Cor do ícone
            $table->string('background_color')->default('#6366f1'); // Cor de fundo do wrapper
            $table->string('border_color')->nullable(); // Cor da borda (opcional)
            $table->string('text_color')->default('#ffffff'); // Cor do texto
            $table->string('hover_background_color')->nullable(); // Cor de fundo no hover
            $table->string('hover_icon_color')->nullable(); // Cor do ícone no hover
            $table->boolean('is_active')->default(true); // Se a personalização está ativa
            $table->timestamps();
            
            // Índices
            $table->index(['project_id', 'category_id']);
            $table->index(['project_id', 'is_active']);
            
            // Foreign keys
            $table->foreign('project_id')->references('id')->on('projects')->onDelete('cascade');
            $table->foreign('category_id')->references('id')->on('music_categories')->onDelete('cascade');
            
            // Garantir que cada projeto só tenha uma configuração por categoria
            $table->unique(['project_id', 'category_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_category_colors');
    }
};