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
        Schema::table('music_categories', function (Blueprint $table) {
            // Adicionar campos para sistema hierárquico
            $table->unsignedBigInteger('parent_id')->nullable()->after('id');
            $table->integer('level')->default(0)->after('parent_id'); // 0 = gênero principal, 1 = subgênero
            $table->integer('sort_order')->default(0)->after('level'); // Ordem de exibição
            $table->boolean('has_subgenres')->default(false)->after('sort_order'); // Se tem subgêneros
            
            // Adicionar foreign key para relacionamento hierárquico
            $table->foreign('parent_id')->references('id')->on('music_categories')->onDelete('cascade');
            
            // Adicionar índice para melhor performance
            $table->index(['parent_id', 'level', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_categories', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropIndex(['parent_id', 'level', 'is_active']);
            $table->dropColumn(['parent_id', 'level', 'sort_order', 'has_subgenres']);
        });
    }
};