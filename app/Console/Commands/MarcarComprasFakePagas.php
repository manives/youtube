<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class MarcarComprasFakePagas extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifas:marcar-fakes-pagas 
                            {--rifa= : ID da rifa} 
                            {--status=PENDING : Status atual a filtrar (ex.: PENDING)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Marca compras fake como PAID e transforma números reservados em vendidos';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $rifaId = $this->option('rifa');
        $status = $this->option('status') ?: 'PENDING';

        $query = \App\Models\RifaPayment::query()
            ->where('status', $status)
            ->where(function ($q) {
                $q->where('payment_data->fake', true)
                  ->orWhere('payment_data', 'like', '%"fake":true%');
            });
        if ($rifaId) $query->where('rifa_id', $rifaId);

        $payments = $query->get();
        if ($payments->isEmpty()) {
            $this->info('Nenhum pagamento fake encontrado.');
            return 0;
        }

        $bar = $this->output->createProgressBar($payments->count());
        $bar->start();

        foreach ($payments as $payment) {
            $payment->status = 'PAID';
            $payment->paid_at = now();
            $payment->save();

            $numeros = is_string($payment->numeros_selecionados)
                ? json_decode($payment->numeros_selecionados, true)
                : ($payment->numeros_selecionados ?? []);
            if (!empty($numeros)) {
                \App\Models\RifaNumero::where('rifa_id', $payment->rifa_id)
                    ->whereIn('numero', $numeros)
                    ->update([
                        'status' => 'vendido',
                        'participante_id' => $payment->participante_id,
                        'comprado_em' => now(),
                    ]);
            }
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info('✅ Compras fake marcadas como PAID com sucesso.');
        return 0;
    }
}
