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
        Schema::table('rifa_presenteados', function (Blueprint $table) {
            $table->string('presenteado_telefone_ddi', 5)->nullable()->after('presenteado_telefone');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_presenteados', function (Blueprint $table) {
            $table->dropColumn('presenteado_telefone_ddi');
        });
    }
};
