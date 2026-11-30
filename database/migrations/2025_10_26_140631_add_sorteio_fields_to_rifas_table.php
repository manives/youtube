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
        Schema::table('rifas', function (Blueprint $table) {
            // Campos para sorteio
            $table->string('link_sorteio')->nullable()->after('concurso_loteria');
            $table->string('numero_sorteado', 20)->nullable()->after('link_sorteio');
            $table->string('num_ganhador', 20)->nullable()->after('numero_sorteado');
            $table->boolean('sorteio_realizado')->default(false)->after('num_ganhador');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn(['link_sorteio', 'numero_sorteado', 'num_ganhador', 'sorteio_realizado']);
        });
    }
};
