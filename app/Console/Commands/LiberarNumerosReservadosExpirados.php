<?php

namespace App\Console\Commands;

use App\Models\RifaNumero;
use Illuminate\Console\Command;

class LiberarNumerosReservadosExpirados extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifa:liberar-numeros-expirados';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Libera números de rifa que foram reservados mas expiraram sem pagamento';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Verificando números reservados expirados...');
        
        $numerosExpirados = RifaNumero::where('status', 'reservado')
            ->where('reservado_ate', '<', now())
            ->get();
            
        if ($numerosExpirados->isEmpty()) {
            $this->info('Nenhum número reservado expirado encontrado.');
            return 0;
        }
        
        $this->info("Encontrados {$numerosExpirados->count()} números expirados:");
        
        foreach ($numerosExpirados as $numero) {
            $this->line("- Número {$numero->numero} da rifa {$numero->rifa_id} (expirou em {$numero->reservado_ate})");
            
            $numero->update([
                'status' => 'disponivel',
                'reservado_ate' => null,
                'participante_id' => null
            ]);
        }
        
        $this->info("✅ {$numerosExpirados->count()} números foram liberados e voltaram para disponível.");
        
        return 0;
    }
}