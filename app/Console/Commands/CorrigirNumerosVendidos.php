<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Rifa;
use App\Models\RifaPayment;
use App\Models\RifaNumero;
use Illuminate\Support\Facades\DB;

class CorrigirNumerosVendidos extends Command
{
    protected $signature = 'corrigir:numeros-vendidos {slug} {participante_id}';
    protected $description = 'Corrige números vendidos para um participante baseado nos pagamentos PAID';

    public function handle()
    {
        $slug = $this->argument('slug');
        $participanteId = $this->argument('participante_id');
        
        $rifa = Rifa::where('slug', $slug)->first();
        if (!$rifa) {
            $this->error("Rifa não encontrada: {$slug}");
            return 1;
        }
        
        $this->info("Rifa encontrada: {$rifa->nome} (ID: {$rifa->id})");
        
        // Buscar todos os pagamentos PAID do participante
        $payments = RifaPayment::where('rifa_id', $rifa->id)
            ->where('participante_id', $participanteId)
            ->where('status', 'PAID')
            ->get();
        
        $this->info("Encontrados {$payments->count()} pagamentos PAID");
        
        $totalNumerosAtualizados = 0;
        
        DB::beginTransaction();
        
        try {
            foreach ($payments as $payment) {
                $numeros = is_string($payment->numeros_selecionados) 
                    ? json_decode($payment->numeros_selecionados, true) 
                    : $payment->numeros_selecionados;
                
                if (!is_array($numeros) || empty($numeros)) {
                    $this->warn("Pagamento {$payment->id} não tem números selecionados");
                    continue;
                }
                
                $this->info("Processando pagamento {$payment->id} (Order: {$payment->order_id})");
                $this->info("Números: " . implode(', ', $numeros));
                
                // Atualizar números para vendido com o participante correto
                $atualizados = RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numeros)
                    ->update([
                        'status' => 'vendido',
                        'participante_id' => $participanteId,
                        'comprado_em' => $payment->paid_at ?? $payment->created_at
                    ]);
                
                $totalNumerosAtualizados += $atualizados;
                $this->info("  → {$atualizados} números atualizados");
            }
            
            DB::commit();
            
            $this->info("\n✅ Total de números atualizados: {$totalNumerosAtualizados}");
            
        } catch (\Exception $e) {
            DB::rollBack();
            $this->error("Erro ao corrigir números: " . $e->getMessage());
            return 1;
        }
        
        return 0;
    }
}

