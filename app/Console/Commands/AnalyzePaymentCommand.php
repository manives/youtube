<?php

namespace App\Console\Commands;

use App\Models\Payment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AnalyzePaymentCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'payment:analyze {order_id : O order_id do pagamento}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Analisa um pagamento específico sem fazer modificações';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $orderId = $this->argument('order_id');
        
        $this->info("=" . str_repeat("=", 80));
        $this->info("ANÁLISE DE PAGAMENTO EM PRODUÇÃO");
        $this->info("Order ID: {$orderId}");
        $this->info("=" . str_repeat("=", 80));
        $this->newLine();

        // 1. Buscar pagamento no banco
        $payment = Payment::where('order_id', $orderId)->first();

        if (!$payment) {
            $this->error("❌ PAGAMENTO NÃO ENCONTRADO NO BANCO DE DADOS");
            $this->warn("Tentando buscar por reference_id...");
            
            $payment = Payment::where('reference_id', $orderId)->first();
            
            if (!$payment) {
                $this->error("❌ Também não encontrado por reference_id");
                return 1;
            } else {
                $this->warn("⚠️  Encontrado por reference_id, mas order_id é diferente");
            }
        }

        // 2. Exibir informações do pagamento
        $this->info("📋 INFORMAÇÕES DO PAGAMENTO NO BANCO:");
        $this->line(str_repeat("-", 80));
        $this->line("ID: {$payment->id}");
        $this->line("Order ID: {$payment->order_id}");
        $this->line("Reference ID: {$payment->reference_id}");
        $this->line("Status Atual: {$payment->status}");
        $this->line("Tipo: {$payment->type}");
        $this->line("Valor: R$ " . number_format($payment->value, 2, ',', '.'));
        $this->line("Cliente: {$payment->customer_name} ({$payment->customer_email})");
        $this->line("Criado em: {$payment->created_at}");
        $this->line("Paid At: " . ($payment->paid_at ? $payment->paid_at : 'N/A'));
        $this->line("Cupom ID: " . ($payment->coupon_id ?? 'N/A'));
        $this->newLine();

        // 3. Verificar payment_data
        $this->info("📦 DADOS DO PAGAMENTO (payment_data):");
        $this->line(str_repeat("-", 80));
        
        if ($payment->payment_data) {
            $paymentData = is_string($payment->payment_data) 
                ? json_decode($payment->payment_data, true) 
                : $payment->payment_data;
            
            $this->line("Status no payment_data: " . ($paymentData['status'] ?? 'N/A'));
            
            if (isset($paymentData['charges']) && is_array($paymentData['charges']) && count($paymentData['charges']) > 0) {
                $charge = $paymentData['charges'][0];
                $this->line("Charge Status: " . ($charge['status'] ?? 'N/A'));
                $this->line("Charge ID: " . ($charge['id'] ?? 'N/A'));
                
                if (isset($charge['paid_at'])) {
                    $this->line("Paid At (API): {$charge['paid_at']}");
                }
            }
            
            if (isset($paymentData['updated_at'])) {
                $this->line("Última atualização (API): {$paymentData['updated_at']}");
            }
        } else {
            $this->warn("⚠️  payment_data está vazio ou nulo");
        }
        $this->newLine();

        // 4. Consultar status atual na API do PagBank
        $this->info("🔍 CONSULTANDO STATUS ATUAL NA API DO PAGBANK:");
        $this->line(str_repeat("-", 80));

        try {
            $token = env('PAGBANK_TOKEN');
            $environment = env('PAGBANK_ENVIRONMENT', 'production');
            $baseUrl = $environment === 'sandbox' 
                ? env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com')
                : env('PAGBANK_PRODUCTION_URL', 'https://api.pagseguro.com');
            
            $this->line("Consultando API: {$baseUrl}/orders/{$orderId}");
            
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'Content-Type' => 'application/json',
                'Accept' => 'application/json'
            ])->get("{$baseUrl}/orders/{$orderId}");
            
            if (!$response->successful()) {
                $this->error("❌ Erro ao consultar API: " . $response->status());
                $this->line("Resposta: " . $response->body());
                return 1;
            }
            
            $apiData = $response->json();
            
            $this->newLine();
            $this->info("📊 RESPOSTA DA API:");
            $this->line(str_repeat("-", 80));
            $this->line("Status na API: " . ($apiData['status'] ?? 'N/A'));
            
            if (isset($apiData['charges']) && is_array($apiData['charges']) && count($apiData['charges']) > 0) {
                foreach ($apiData['charges'] as $index => $charge) {
                    $this->line("\nCharge #" . ($index + 1) . ":");
                    $this->line("  - ID: " . ($charge['id'] ?? 'N/A'));
                    $this->line("  - Status: " . ($charge['status'] ?? 'N/A'));
                    $this->line("  - Paid At: " . ($charge['paid_at'] ?? 'N/A'));
                    
                    if (isset($charge['amount'])) {
                        $amount = $charge['amount'];
                        $value = is_array($amount) ? ($amount['value'] ?? 0) : $amount;
                        $this->line("  - Valor: R$ " . number_format($value / 100, 2, ',', '.'));
                    }
                }
            }
            
            // Comparar status
            $apiStatus = $apiData['status'] ?? null;
            $chargeStatus = $apiData['charges'][0]['status'] ?? null;
            $dbStatus = $payment->status;
            
            $this->newLine();
            $this->info("🔍 COMPARAÇÃO DE STATUS:");
            $this->line(str_repeat("-", 80));
            $this->line("Status no Banco: {$dbStatus}");
            $this->line("Status na API (order): " . ($apiStatus ?? 'N/A'));
            $this->line("Status na API (charge): " . ($chargeStatus ?? 'N/A'));
            
            // Verificar se deveria estar PAID
            $shouldBePaid = in_array($chargeStatus, ['PAID', 'AUTHORIZED', 'COMPLETED', 'AVAILABLE']) 
                         || in_array($apiStatus, ['PAID', 'AUTHORIZED', 'COMPLETED', 'AVAILABLE']);
            
            if ($shouldBePaid && $dbStatus !== 'PAID') {
                $this->newLine();
                $this->warn("⚠️  PROBLEMA IDENTIFICADO:");
                $this->line("   A API indica que o pagamento está PAID, mas no banco está como {$dbStatus}");
                $this->newLine();
                $this->line("   Possíveis causas:");
                $this->line("   1. Webhook não foi recebido");
                $this->line("   2. Webhook falhou ao processar");
                $this->line("   3. Erro no mapeamento de status");
                $this->line("   4. Problema na conexão com o banco durante o webhook");
                
                // Verificar logs recentes
                $this->newLine();
                $this->info("📜 VERIFICANDO LOGS RECENTES:");
                $this->line(str_repeat("-", 80));
                
                $logFile = storage_path('logs/laravel.log');
                if (file_exists($logFile)) {
                    $logs = file_get_contents($logFile);
                    $lines = explode("\n", $logs);
                    $relevantLines = [];
                    
                    foreach ($lines as $line) {
                        if (strpos($line, $orderId) !== false) {
                            $relevantLines[] = $line;
                        }
                    }
                    
                    if (count($relevantLines) > 0) {
                        $this->line("Encontradas " . count($relevantLines) . " linhas de log relacionadas");
                        $this->line("\nÚltimas 10 ocorrências:");
                        foreach (array_slice($relevantLines, -10) as $line) {
                            $this->line($line);
                        }
                    } else {
                        $this->warn("⚠️  Nenhum log encontrado para este order_id");
                    }
                }
                
                $this->newLine();
                $this->info("💡 RECOMENDAÇÕES:");
                $this->line(str_repeat("-", 80));
                $this->line("1. Para corrigir manualmente (após autorização):");
                $this->line("   php artisan payment:fix-status {$orderId}");
                $this->newLine();
                $this->line("2. Verificar configuração do webhook no PagBank");
                $this->line("3. Verificar se há problemas de rede/firewall bloqueando webhooks");
                $this->line("4. Considerar implementar polling periódico para atualizar status");
                
            } elseif (!$shouldBePaid && $dbStatus === 'PAID') {
                $this->warn("⚠️  INCONSISTÊNCIA:");
                $this->line("   O banco indica PAID, mas a API não confirma");
            } elseif ($shouldBePaid && $dbStatus === 'PAID') {
                $this->info("✅ Status está correto (PAID em ambos)");
            } else {
                $this->info("ℹ️  Status consistente (não está PAID em nenhum)");
            }
            
        } catch (\Exception $e) {
            $this->error("❌ Erro ao consultar API: " . $e->getMessage());
            return 1;
        }

        $this->newLine();
        $this->line(str_repeat("=", 80));
        $this->info("ANÁLISE CONCLUÍDA");
        $this->line(str_repeat("=", 80));

        return 0;
    }
}

