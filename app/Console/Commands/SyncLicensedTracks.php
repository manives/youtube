<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Services\ContractService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SyncLicensedTracks extends Command
{
    protected $signature   = 'licensing:sync-tracks {--payment_id= : Sincronizar apenas um pagamento específico}';
    protected $description = 'Popula a tabela music_track_payments para pagamentos legados que ainda não possuem registros na pivot.';

    public function handle()
    {
        $paymentId = $this->option('payment_id');

        $query = Payment::query();

        if ($paymentId) {
            $query->where('id', $paymentId);
        } else {
            // Apenas pagamentos que ainda NÃO têm registros na pivot
            $query->whereDoesntHave('licensedTracks');
        }

        $payments = $query->get();
        $this->info("Encontrados {$payments->count()} pagamentos para sincronizar.");

        $service = new ContractService();
        $synced  = 0;
        $skipped = 0;

        foreach ($payments as $payment) {
            $pricingData    = $payment->response_data['pricing_result'] ?? $payment->response_data['pricing'] ?? [];
            $itemsBreakdown = collect($pricingData['items'] ?? $payment->response_data['items_pricing'] ?? []);

            if ($itemsBreakdown->isEmpty()) {
                $this->warn("  ⚠ Pagamento #{$payment->id} sem itens. Ignorando.");
                $skipped++;
                continue;
            }

            // Reutiliza a lógica privada via reflexão (ou duplicamos aqui diretamente)
            $syncData = [];
            foreach ($itemsBreakdown as $item) {
                $musicId = $item['id'] ?? $item['music_id'] ?? null;

                if (!$musicId && !empty($item['reference_id'])) {
                    $musicId = str_replace(['HIT-', 'LICENSE-'], '', $item['reference_id']);
                }

                if ($musicId && is_numeric($musicId)) {
                    $syncData[(int)$musicId] = [
                        'price'        => ($item['applied_price'] ?? ($item['unit_amount'] ?? 0)) / 100,
                        'license_type' => str_starts_with($payment->reference_id, 'AUDITION-') ? 'audition' : 'standard',
                    ];
                }
            }

            if (!empty($syncData)) {
                $payment->licensedTracks()->syncWithoutDetaching($syncData);
                $this->info("  ✓ Pagamento #{$payment->id} ({$payment->reference_id}): " . count($syncData) . " música(s) vinculada(s).");
                $synced++;
            } else {
                $this->warn("  ⚠ Pagamento #{$payment->id}: IDs de músicas não encontrados nos metadados.");
                $skipped++;
            }
        }

        $this->newLine();
        $this->info("Concluído: {$synced} sincronizados, {$skipped} ignorados.");
        return Command::SUCCESS;
    }
}
