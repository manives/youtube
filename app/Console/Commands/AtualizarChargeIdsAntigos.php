<?php

namespace App\Console\Commands;

use App\Models\RifaPayment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AtualizarChargeIdsAntigos extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifas:atualizar-charge-ids 
                            {--rifa= : ID da rifa específica para processar}
                            {--status= : Filtrar por status (ex: PAID)}
                            {--limit= : Limite de registros para processar}
                            {--force : Forçar atualização mesmo quando charge_id já existe}
                            {--only-char : Atualizar apenas registros com charge_id no formato CHAR_XXXXX}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Consulta pagamentos antigos na API do PagBank e atualiza o charge_id no banco de dados';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🔄 Iniciando atualização de charge_ids...');
        
        // Construir query
        if ($this->option('force')) {
            // Se --force, processar todos os registros com order_id
            $query = RifaPayment::whereNotNull('order_id')
                ->where('order_id', '!=', '');
            $this->info('⚠️  Modo FORCE ativado: atualizando todos os registros (mesmo com charge_id existente)');
        } elseif ($this->option('only-char')) {
            // Atualizar apenas registros com charge_id no formato CHAR_XXXXX
            $query = RifaPayment::whereNotNull('charge_id')
                ->where('charge_id', 'like', 'CHAR_%')
                ->whereNotNull('order_id')
                ->where('order_id', '!=', '');
            $this->info('🔄 Atualizando apenas registros com charge_id no formato CHAR_XXXXX');
        } else {
            // Padrão: apenas registros sem charge_id
            $query = RifaPayment::whereNull('charge_id')
                ->whereNotNull('order_id')
                ->where('order_id', '!=', '');
        }
        
        // Filtrar por rifa se especificado
        if ($this->option('rifa')) {
            $query->where('rifa_id', $this->option('rifa'));
            $this->info("📋 Processando apenas rifa ID: {$this->option('rifa')}");
        }
        
        // Filtrar por status se especificado
        if ($this->option('status')) {
            $query->where('status', $this->option('status'));
            $this->info("📊 Filtrando por status: {$this->option('status')}");
        }
        
        // Limite se especificado
        if ($this->option('limit')) {
            $query->limit($this->option('limit'));
            $this->info("🔢 Limite de registros: {$this->option('limit')}");
        }
        
        $payments = $query->orderBy('created_at', 'desc')->get();
        
        if ($payments->count() === 0) {
            $this->warn('⚠️  Nenhum pagamento encontrado sem charge_id.');
            return 0;
        }
        
        $this->info("📦 Encontrados {$payments->count()} pagamento(s) para processar.");
        $this->newLine();
        
        $bar = $this->output->createProgressBar($payments->count());
        $bar->start();
        
        $atualizados = 0;
        $erros = 0;
        $semChargeId = 0;
        
        foreach ($payments as $payment) {
            try {
                $chargeIdAtual = $payment->charge_id;
                $chargeIdNovo = $this->consultarChargeId($payment->order_id);
                
                if ($chargeIdNovo) {
                    // Verificar se o novo ID é diferente do atual (e melhor - UUID vs CHAR)
                    $deveAtualizar = false;
                    
                    if (!$chargeIdAtual) {
                        // Sem charge_id atual, sempre atualizar
                        $deveAtualizar = true;
                    } elseif ($this->option('force')) {
                        // Modo force, sempre atualizar
                        $deveAtualizar = true;
                    } elseif (strpos($chargeIdAtual, 'CHAR_') === 0 && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $chargeIdNovo)) {
                        // Se atual é CHAR_XXXXX e novo é UUID, atualizar (UUID é melhor)
                        $deveAtualizar = true;
                    } elseif ($chargeIdNovo !== $chargeIdAtual) {
                        // Se são diferentes e não é modo force, perguntar? Não, apenas atualizar se for UUID melhor
                        $deveAtualizar = false;
                    }
                    
                    if ($deveAtualizar) {
                        $payment->update(['charge_id' => $chargeIdNovo]);
                        $atualizados++;
                        
                        Log::info('Charge ID atualizado via comando', [
                            'payment_id' => $payment->id,
                            'order_id' => $payment->order_id,
                            'charge_id_anterior' => $chargeIdAtual,
                            'charge_id_novo' => $chargeIdNovo,
                            'rifa_id' => $payment->rifa_id
                        ]);
                    } else {
                        $this->line("  ⏭️  Payment {$payment->id}: mantendo charge_id atual ({$chargeIdAtual})");
                    }
                } else {
                    $semChargeId++;
                    Log::warning('Charge ID não encontrado na API', [
                        'payment_id' => $payment->id,
                        'order_id' => $payment->order_id,
                        'charge_id_atual' => $chargeIdAtual,
                        'rifa_id' => $payment->rifa_id
                    ]);
                }
                
                // Pequeno delay para não sobrecarregar a API
                usleep(200000); // 0.2 segundos
                
            } catch (\Exception $e) {
                $erros++;
                Log::error('Erro ao atualizar charge_id', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'error' => $e->getMessage()
                ]);
            }
            
            $bar->advance();
        }
        
        $bar->finish();
        $this->newLine(2);
        
        // Resumo
        $this->info('✅ Atualização concluída!');
        $this->table(
            ['Métrica', 'Quantidade'],
            [
                ['Total processados', $payments->count()],
                ['Atualizados com sucesso', $atualizados],
                ['Sem charge_id na API', $semChargeId],
                ['Erros', $erros]
            ]
        );
        
        return 0;
    }
    
    /**
     * Consultar charge_id na API do PagBank
     */
    private function consultarChargeId($orderId)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . config('pagbank.token'),
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ])->get(config('pagbank.api_url') . '/orders/' . $orderId);
            
            if ($response->successful()) {
                $responseData = $response->json();
                
                // Log completo da estrutura para análise
                Log::info('Estrutura completa da resposta PagBank para análise de charge_id', [
                    'order_id' => $orderId,
                    'response_structure' => $responseData,
                    'charges_structure' => $responseData['charges'] ?? 'não encontrado'
                ]);
                
                // Buscar o ID da transação (que aparece no comprovante)
                // Pode estar em vários lugares da estrutura
                $transactionId = null;
                
                if (isset($responseData['charges']) && 
                    is_array($responseData['charges']) && 
                    count($responseData['charges']) > 0) {
                    
                    $charge = $responseData['charges'][0];
                    
                    // Tentar diferentes campos onde o ID pode estar
                    // 1. charges[0].id (formato CHAR_XXXXX) - ID da charge
                    $chargeId = $charge['id'] ?? null;
                    
                    // 2. charges[0].payment_response.transaction_id ou similar
                    // 3. charges[0].links pode ter informações
                    // 4. Verificar se há um campo 'transaction_id', 'payment_id', ou similar
                    
                    // Buscar recursivamente por IDs no formato UUID (6eadcc6e-ebe9-480d-a511-751fbf07e3d4)
                    foreach ($charge as $key => $value) {
                        if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                            $transactionId = $value;
                            Log::info('ID de transação encontrado (formato UUID)', [
                                'campo' => $key,
                                'valor' => $transactionId,
                                'order_id' => $orderId
                            ]);
                            break;
                        }
                        
                        // Se for um array, buscar recursivamente
                        if (is_array($value)) {
                            $found = $this->buscarUuidRecursivo($value);
                            if ($found) {
                                $transactionId = $found;
                                Log::info('ID de transação encontrado recursivamente', [
                                    'campo_pai' => $key,
                                    'valor' => $transactionId,
                                    'order_id' => $orderId
                                ]);
                                break;
                            }
                        }
                    }
                    
                    // Se não encontrou UUID, usar o charge_id (CHAR_XXXXX)
                    if (!$transactionId && $chargeId) {
                        $transactionId = $chargeId;
                        Log::info('Usando charge_id (CHAR_XXXXX) como fallback', [
                            'charge_id' => $chargeId,
                            'order_id' => $orderId
                        ]);
                    }
                    
                    return $transactionId;
                }
            }
            
            return null;
            
        } catch (\Exception $e) {
            Log::error('Erro ao consultar API do PagBank', [
                'order_id' => $orderId,
                'error' => $e->getMessage()
            ]);
            
            throw $e;
        }
    }
    
    /**
     * Buscar recursivamente por UUID na estrutura de dados
     */
    private function buscarUuidRecursivo($data, $maxDepth = 5, $currentDepth = 0)
    {
        if ($currentDepth >= $maxDepth) {
            return null;
        }
        
        foreach ($data as $key => $value) {
            if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                // Verificar se não é um campo genérico (como created_at que pode ter formato similar)
                $keyLower = strtolower($key);
                if (stripos($keyLower, 'id') !== false || 
                    stripos($keyLower, 'transaction') !== false ||
                    stripos($keyLower, 'payment') !== false ||
                    stripos($keyLower, 'charge') !== false) {
                    return $value;
                }
            }
            
            if (is_array($value)) {
                $found = $this->buscarUuidRecursivo($value, $maxDepth, $currentDepth + 1);
                if ($found) {
                    return $found;
                }
            }
        }
        
        return null;
    }
}
