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
        DB::table('settings')
            ->where('system', 'financial')
            ->where('key', 'kyc_withdrawal_limit')
            ->update([
                'value' => '5000.00',
                'description' => 'Limite diário padrão de saque para usuários KYC (valor numérico para cálculo)'
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('settings')
            ->where('system', 'financial')
            ->where('key', 'kyc_withdrawal_limit')
            ->update([
                'value' => 'R$ 5.000,00 / dia',
                'description' => 'Limite diário padrão de saque para usuários KYC'
            ]);
    }
};
