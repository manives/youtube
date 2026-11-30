<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use Illuminate\Support\Facades\Log;

class LimparReservasCuponsExpiradas extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupons:limpar-reservas-expiradas';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Limpa reservas de cupons que expiraram (reservado_ate < agora)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Limpando reservas de cupons expiradas...');
        
        // Buscar cupons com reservas expiradas
        $cuponsComReservaExpirada = Coupon::whereNotNull('reservado_ate')
            ->where('reservado_ate', '<', now())
            ->get();
        
        $cuponsLiberados = 0;
        
        foreach ($cuponsComReservaExpirada as $cupom) {
            // Verificar se o cupom não foi efetivamente utilizado (sem utilizado_em ou com pagamento não confirmado)
            $deveLiberar = false;
            
            if (!$cupom->utilizado_em) {
                // Cupom reservado mas nunca marcado como utilizado
                $deveLiberar = true;
            } else if ($cupom->payment_id) {
                // Verificar se o pagamento foi confirmado
                $payment = \App\Models\Payment::find($cupom->payment_id);
                
                if (!$payment || !in_array($payment->status, ['PAID', 'AUTHORIZED', 'COMPLETED', 'APPROVED'])) {
                    $deveLiberar = true;
                }
            }
            
            if ($deveLiberar) {
                $cupom->liberarReserva();
                
                // Se estava marcado como utilizado mas o pagamento não foi confirmado, reativar
                if ($cupom->utilizado_em) {
                    $cupom->update([
                        'ativo' => true,
                        'utilizado_em' => null
                    ]);
                }
                
                Log::info("Reserva expirada liberada automaticamente", [
                    'cupom_id' => $cupom->id,
                    'codigo' => $cupom->codigo,
                    'payment_id' => $cupom->payment_id,
                    'reservado_ate_anterior' => $cupom->reservado_ate->format('Y-m-d H:i:s')
                ]);
                
                $cuponsLiberados++;
            }
        }
        
        $this->info("$cuponsLiberados reservas de cupons expiradas foram liberadas.");
        
        return 0;
    }
} 