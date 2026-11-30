<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;

class LiberarCuponsOrfaos extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupons:liberar-orfaos {--dry-run : Apenas mostrar quais cupons seriam liberados sem fazer alterações}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Libera cupons que foram marcados como utilizados mas não têm pagamento confirmado associado';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');
        
        $this->info('Procurando cupons órfãos...');
        
        // Buscar cupons que foram marcados como utilizados
        $cuponsUtilizados = Coupon::whereNotNull('utilizado_em')->get();
        
        $cuponsLiberados = 0;
        $cuponsAnalisados = 0;
        
        foreach ($cuponsUtilizados as $cupom) {
            $cuponsAnalisados++;
            
            $deveLiberar = false;
            $motivo = '';
            
            if (!$cupom->payment_id) {
                // Cupom marcado como utilizado mas sem payment_id
                $deveLiberar = true;
                $motivo = 'Sem payment_id associado';
            } else {
                // Verificar se o pagamento existe e foi confirmado
                $payment = Payment::find($cupom->payment_id);
                
                if (!$payment) {
                    $deveLiberar = true;
                    $motivo = 'Payment não encontrado';
                } elseif (!in_array($payment->status, ['PAID', 'AUTHORIZED', 'COMPLETED', 'APPROVED'])) {
                    $deveLiberar = true;
                    $motivo = "Payment com status '{$payment->status}' (não confirmado)";
                }
            }
            
            if ($deveLiberar) {
                $this->line("Cupom #{$cupom->id} ({$cupom->codigo}) - {$motivo}");
                
                if (!$dryRun) {
                    $cupom->update([
                        'ativo' => true,
                        'utilizado_em' => null,
                        'reservado_ate' => null,
                        'payment_id' => null
                    ]);
                    
                    Log::info("Cupom órfão liberado via comando", [
                        'cupom_id' => $cupom->id,
                        'codigo' => $cupom->codigo,
                        'motivo' => $motivo,
                        'payment_id_anterior' => $cupom->payment_id
                    ]);
                }
                
                $cuponsLiberados++;
            }
        }
        
        if ($dryRun) {
            $this->info("\n[DRY RUN] {$cuponsLiberados} cupons seriam liberados de {$cuponsAnalisados} analisados.");
            $this->info("Execute sem --dry-run para fazer as alterações.");
        } else {
            $this->info("\n{$cuponsLiberados} cupons liberados de {$cuponsAnalisados} analisados.");
        }
        
        return 0;
    }
} 