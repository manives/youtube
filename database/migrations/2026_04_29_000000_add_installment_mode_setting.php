<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Adiciona o parâmetro que controla o modo de parcelamento do checkout.
     *
     * Valores:
     *   'interest_free' → Lojista absorve os juros — cliente vê N x de R$ X sem juros
     *   'with_interest'  → Cliente paga os juros — cada parcela calculada com 2.99% a.m. (Price)
     */
    public function up(): void
    {
        DB::table('settings')->updateOrInsert(
            ['system' => 'checkout', 'key' => 'installment_mode'],
            [
                'value'       => 'interest_free',
                'description' => 'Modo de parcelamento: interest_free (sem juros para o cliente) ou with_interest (cliente paga juros de 2.99% a.m.)',
                'created_at'  => now(),
                'updated_at'  => now(),
            ]
        );

        // Número máximo de parcelas disponíveis (1–12)
        DB::table('settings')->updateOrInsert(
            ['system' => 'checkout', 'key' => 'max_installments'],
            [
                'value'       => '12',
                'description' => 'Número máximo de parcelas disponíveis no checkout (1 a 12).',
                'created_at'  => now(),
                'updated_at'  => now(),
            ]
        );

        // Valor mínimo da parcela em centavos (padrão R$ 5,00 = 500)
        DB::table('settings')->updateOrInsert(
            ['system' => 'checkout', 'key' => 'min_installment_value'],
            [
                'value'       => '500',
                'description' => 'Valor mínimo de cada parcela em centavos. Ex: 500 = R$ 5,00.',
                'created_at'  => now(),
                'updated_at'  => now(),
            ]
        );
    }

    public function down(): void
    {
        DB::table('settings')
            ->where('system', 'checkout')
            ->whereIn('key', ['installment_mode', 'max_installments', 'min_installment_value'])
            ->delete();
    }
};
