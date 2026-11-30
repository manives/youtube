<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (config('database.default') === 'sqlite' || DB::getDriverName() === 'sqlite') {
            return;
        }

        // MariaDB: Remover a CHECK CONSTRAINT que exige json_valid
        // O nome da constraint pode variar, mas no tinker vimos que era 'dados_adicionais' ou similar.
        // Vamos usar um SQL bruto para alterar o tipo da coluna para TEXT sem a constraint.
        DB::statement('ALTER TABLE `contratos` MODIFY `dados_adicionais` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT "Dados adicionais do contrato"');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('ALTER TABLE `contratos` MODIFY `dados_adicionais` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT "Dados adicionais do contrato" CHECK (json_valid(`dados_adicionais`))');
    }
};
