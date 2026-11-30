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
        Schema::create('music_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // Nome da categoria (ex: POP, Rock, Sertanejo)
            $table->string('slug')->unique(); // Slug para URLs (ex: pop, rock, sertanejo)
            $table->text('description')->nullable(); // Descrição da categoria
            $table->string('icon')->nullable(); // Ícone da categoria (FontAwesome ou custom)
            $table->string('color')->default('#ffffff'); // Cor padrão do ícone da categoria
            $table->boolean('is_system')->default(false); // Se é uma categoria do sistema
            $table->boolean('needs_review')->default(false); // Se precisa de revisão (categorias criadas por usuários)
            $table->boolean('is_active')->default(true); // Se a categoria está ativa
            $table->unsignedBigInteger('created_by')->nullable(); // Usuário que criou a categoria
            $table->timestamps();
            
            // Índices
            $table->index(['is_active', 'is_system']);
            $table->index('needs_review');
            $table->index('created_by');
            
            // Foreign key para usuário criador
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_categories');
    }
};