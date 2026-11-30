<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Atualizar URL do Sacadeiro
        DB::table('menu_items')
            ->where('url', '/sacadeiro')
            ->orWhere('label', 'Sacadeiro')
            ->update(['url' => '/escritorio-virtual/sacadeiro']);

        // Atualizar URL do Aprimorar (Figuras de Linguagem)
        DB::table('menu_items')
            ->where('url', '/figuras-de-linguagem')
            ->orWhere('label', 'Aprimorar')
            ->update(['url' => '/escritorio-virtual/figuras-de-linguagem']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('menu_items')
            ->where('label', 'Sacadeiro')
            ->update(['url' => '/sacadeiro']);

        DB::table('menu_items')
            ->where('label', 'Aprimorar')
            ->update(['url' => '/figuras-de-linguagem']);
    }
};
