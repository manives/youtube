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
        Schema::table('rifa_resultados', function (Blueprint $table) {
            $table->string('num_ganhador', 20)->nullable()->after('numero_sorteado');
            $table->boolean('notificacoes_enviadas')->default(false)->after('hash_verificacao');
            $table->string('link_sorteio')->nullable()->after('num_ganhador');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_resultados', function (Blueprint $table) {
            $table->dropColumn(['num_ganhador', 'notificacoes_enviadas', 'link_sorteio']);
        });
    }
};

