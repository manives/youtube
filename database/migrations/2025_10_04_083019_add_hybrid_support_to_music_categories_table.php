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
            // Adicionar campo para identificar híbridos
            $table->boolean('is_hybrid')->default(false)->after('has_subgenres');
            
            // Adicionar campo para categorias base do híbrido (JSON)
            $table->json('hybrid_base_categories')->nullable()->after('is_hybrid');
            
            // Adicionar campo para nível máximo (suportar até 4 níveis: 0=Principal, 1=Subgênero, 2=Sub-subgênero, 3=Híbrido)
            $table->unsignedTinyInteger('max_level')->default(3)->after('level');
            
            // Adicionar campo para origem do híbrido
            $table->string('hybrid_origin')->nullable()->after('hybrid_base_categories'); // ex: "Fusão", "Experimental", "Regional"
            
            // Adicionar campo para década de origem
            $table->string('decade_origin')->nullable()->after('hybrid_origin'); // ex: "1960s", "2000s", "2010s"
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_categories', function (Blueprint $table) {
            $table->dropColumn([
                'is_hybrid',
                'hybrid_base_categories', 
                'max_level',
                'hybrid_origin',
                'decade_origin'
            ]);
        });
    }
};