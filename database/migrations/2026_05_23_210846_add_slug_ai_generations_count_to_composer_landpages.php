<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('composer_landpages', function (Blueprint $table) {
            $table->unsignedInteger('slug_ai_generations_count')->default(0)->after('slug')
                  ->comment('Número total de gerações de slug via IA. Primeira é grátis, demais custam 1 crédito.');
        });
    }

    public function down(): void
    {
        Schema::table('composer_landpages', function (Blueprint $table) {
            $table->dropColumn('slug_ai_generations_count');
        });
    }
};
