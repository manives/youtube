<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Vinculação direta ao usuário (campo que faltava vs. `pagamentos`)
            $table->unsignedBigInteger('user_id')->nullable()->after('id');
            $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();

            // Campo JSON para armazenar dados de precificação/auditoria
            // (equivalente ao `response_data` da tabela `pagamentos`)
            $table->json('response_data')->nullable()->after('payment_data');

            // Campo `type` normalizado (equivalente ao `payment_type` já existente)
            // Mantemos `payment_type` como nome canônico — nenhuma mudança necessária.

            // Index para buscas por user_id no dashboard
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropIndex(['user_id']);
            $table->dropColumn(['user_id', 'response_data']);
        });
    }
};
