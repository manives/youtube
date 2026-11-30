<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (config('database.default') === 'sqlite' || \Illuminate\Support\Facades\DB::getDriverName() === 'sqlite') {
            return;
        }

        Schema::table('contratos', function (Blueprint $table) {
            // Remove a FK antiga que apontava para 'pagamentos'
            // Usamos try-catch ou checamos se existe para evitar erros se já tiver sido removida manualmente
            try {
                $table->dropForeign('contratos_pagamento_id_foreign');
            } catch (\Exception $e) {
                // Já removida ou nome diferente
            }
            
            // Adiciona a nova FK apontando para a tabela unificada (payments)
            $table->foreign('pagamento_id')
                  ->references('id')
                  ->on('payments')
                  ->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            try {
                $table->dropForeign(['pagamento_id']);
            } catch (\Exception $e) {}

            $table->foreign('pagamento_id')
                  ->references('id')
                  ->on('pagamentos')
                  ->onDelete('set null');
        });
    }
};
