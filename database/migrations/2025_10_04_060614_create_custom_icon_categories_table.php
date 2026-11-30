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
        Schema::create('custom_icon_categories', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('custom_icon_id'); // Ícone personalizado
            $table->string('category_name'); // Nome da categoria (ex: música, interface, negócios)
            $table->timestamps();
            
            // Índices
            $table->index(['custom_icon_id', 'category_name']);
            $table->index('category_name');
            
            // Foreign key
            $table->foreign('custom_icon_id')->references('id')->on('custom_icons')->onDelete('cascade');
            
            // Garantir que cada ícone só tenha uma entrada por categoria
            $table->unique(['custom_icon_id', 'category_name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('custom_icon_categories');
    }
};