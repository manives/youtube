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
        Schema::create('custom_icons', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // Nome único do ícone (ex: music-custom-guitar)
            $table->string('display_name'); // Nome para exibição (ex: Guitarra Personalizada)
            $table->text('svg_content'); // Conteúdo SVG completo
            $table->string('category')->default('custom'); // Categoria do ícone
            $table->text('description')->nullable(); // Descrição opcional
            $table->string('tags')->nullable(); // Tags para busca (separadas por vírgula)
            $table->boolean('is_active')->default(true); // Se o ícone está ativo
            $table->timestamps();
            
            $table->index(['category', 'is_active']);
            $table->index('name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('custom_icons');
    }
};