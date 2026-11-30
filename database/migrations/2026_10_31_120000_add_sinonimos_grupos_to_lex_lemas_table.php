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
        Schema::table('lex_lemas', function (Blueprint $table) {
            if (!Schema::hasColumn('lex_lemas', 'sinonimos_grupos')) {
                $table->json('sinonimos_grupos')->nullable()->after('etimologia');
            }
            if (!Schema::hasColumn('lex_lemas', 'is_enriquecido')) {
                $table->boolean('is_enriquecido')->default(false)->after('sinonimos_grupos')->index();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lex_lemas', function (Blueprint $table) {
            if (Schema::hasColumn('lex_lemas', 'is_enriquecido')) {
                $table->dropColumn('is_enriquecido');
            }
            if (Schema::hasColumn('lex_lemas', 'sinonimos_grupos')) {
                $table->dropColumn('sinonimos_grupos');
            }
        });
    }
};
