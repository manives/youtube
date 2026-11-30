<?php

namespace App\Console\Commands;

use App\Models\Coupon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class LiberarReservasCuponsExpirados extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:liberar-reservas-cupons-expirados';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Libera reservas de cupons que já expiraram';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $agora = now();
        
        // Buscar cupons com reservas expiradas
        $cuponsExpirados = Coupon::where('reservado_ate', '<', $agora)
                            ->whereNotNull('reservado_ate')
                            ->where('ativo', true)
                            ->get();
        
        if ($cuponsExpirados->isEmpty()) {
            $this->info('Nenhum cupom com reserva expirada encontrado.');
            return 0;
        }
        
        $countExpirados = 0;
        
        foreach ($cuponsExpirados as $cupom) {
            $paymentId = $cupom->payment_id;
            
            $cupom->liberarReserva();
            $countExpirados++;
            
            Log::info("Reserva do cupom {$cupom->id} (código: {$cupom->codigo}) liberada automaticamente por expiração.", [
                'payment_id' => $paymentId,
                'reservado_ate' => $cupom->getOriginal('reservado_ate')
            ]);
        }
        
        $this->info("{$countExpirados} reserva(s) de cupom liberada(s) com sucesso.");
        
        return 0;
    }
}
