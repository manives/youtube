<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('lex_flexoes', function (Blueprint $table) {
            $table->string('fonetica_aproximada', 50)->nullable()->after('fonetica_toante');
            $table->index('fonetica_aproximada');
            $table->index(['fonetica_aproximada', 'silabas_qtd']);
        });
    }

    public function down(): void
    {
        Schema::table('lex_flexoes', function (Blueprint $table) {
            $table->dropIndex(['fonetica_aproximada', 'silabas_qtd']);
            $table->dropIndex(['fonetica_aproximada']);
            $table->dropColumn('fonetica_aproximada');
        });
    }
};
