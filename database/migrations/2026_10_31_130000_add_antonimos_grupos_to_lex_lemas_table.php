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
            if (!Schema::hasColumn('lex_lemas', 'antonimos_grupos')) {
                $table->json('antonimos_grupos')->nullable()->after('sinonimos_grupos');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lex_lemas', function (Blueprint $table) {
            if (Schema::hasColumn('lex_lemas', 'antonimos_grupos')) {
                $table->dropColumn('antonimos_grupos');
            }
        });
    }
};
