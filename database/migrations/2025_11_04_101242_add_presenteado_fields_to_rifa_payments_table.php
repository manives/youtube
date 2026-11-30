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
        Schema::table('rifa_payments', function (Blueprint $table) {
            $table->boolean('eh_presente')->default(false)->after('numeros_selecionados');
            $table->string('presenteado_nome')->nullable()->after('eh_presente');
            $table->string('presenteado_email')->nullable()->after('presenteado_nome');
            $table->string('presenteado_telefone')->nullable()->after('presenteado_email');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_payments', function (Blueprint $table) {
            $table->dropColumn([
                'eh_presente',
                'presenteado_nome',
                'presenteado_email',
                'presenteado_telefone'
            ]);
        });
    }
};
