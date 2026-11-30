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
        Schema::table('payments', function (Blueprint $table) {
            // Valor de cada parcela em centavos (ex: 18578 = R$ 185,78)
            $table->unsignedInteger('installment_value_cents')->nullable()->after('installments');
        });

        // ── Backfill: preenche registros existentes ──────────────────────────
        // Usa a fórmula Price (2.99% a.m.) para pagamentos com juros,
        // divisão simples para sem juros.
        $mode = \App\Models\Setting::getValue('installment_mode', 'interest_free', 'checkout');
        $monthlyRate = 0.0299;

        DB::table('payments')
            ->whereNull('installment_value_cents')
            ->whereNotNull('installments')
            ->where('payment_type', 'credit_card')
            ->orderBy('id')
            ->each(function ($payment) use ($mode, $monthlyRate) {
                $n = (int)($payment->installments ?? 1);
                $total = (float)($payment->amount ?? 0); // valor em reais

                if ($n < 1 || $total <= 0) return;

                if ($mode === 'with_interest' && $n > 1) {
                    $pmt = $total * $monthlyRate / (1 - pow(1 + $monthlyRate, -$n));
                    $pmtCents = (int)round($pmt * 100);
                } else {
                    $pmtCents = (int)ceil(($total * 100) / $n);
                }

                DB::table('payments')
                    ->where('id', $payment->id)
                    ->update(['installment_value_cents' => $pmtCents]);
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('installment_value_cents');
        });
    }
};
