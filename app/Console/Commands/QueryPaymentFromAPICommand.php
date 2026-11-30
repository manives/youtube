<?php

namespace App\Console\Commands;

use App\Models\Payment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class QueryPaymentFromAPICommand extends Command
{
    protected $signature = 'payment:query-api {order_id}';
    protected $description = 'Consulta status do pagamento na API do PagBank';

    public function handle()
    {
        $orderId = $this->argument('order_id');
        
        $this->info("Consultando API do PagBank para: {$orderId}");
        $this->newLine();
        
        // Verificar se o pagamento existe no banco
        $payment = Payment::where('order_id', $orderId)->first();
        if (!$payment) {
            $this->error("Pagamento não encontrado no banco de dados!");
            $this->warn("Tentando consultar API mesmo assim...");
        } else {
            $this->info("Status no banco: {$payment->status}");
            $this->newLine();
        }
        
        try {
            $token = env('PAGBANK_TOKEN');
            $environment = env('PAGBANK_ENVIRONMENT', 'production');
            $baseUrl = $environment === 'sandbox' 
                ? env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com')
                : env('PAGBANK_PRODUCTION_URL', 'https://api.pagseguro.com');
            
            $this->line("API URL: {$baseUrl}/orders/{$orderId}");
            $this->line("Ambiente: {$environment}");
            $this->newLine();
            
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'Content-Type' => 'application/json',
                'Accept' => 'application/json'
            ])->timeout(30)->get("{$baseUrl}/orders/{$orderId}");
            
            if (!$response->successful()) {
                $this->error("Erro na API: " . $response->status());
                $this->error("Resposta: " . $response->body());
                return 1;
            }
            
            $data = $response->json();
            
            $this->info("✅ Resposta da API recebida:");
            $this->newLine();
            
            // Informações principais
            $this->table(
                ['Campo', 'Valor'],
                [
                    ['ID', $data['id'] ?? 'N/A'],
                    ['Status (Order)', $data['status'] ?? 'N/A'],
                    ['Criado em', $data['created_at'] ?? 'N/A'],
                    ['Atualizado em', $data['updated_at'] ?? 'N/A'],
                ]
            );
            
            // Informações das charges
            if (isset($data['charges']) && is_array($data['charges'])) {
                $this->newLine();
                $this->info("Charges (" . count($data['charges']) . "):");
                
                foreach ($data['charges'] as $index => $charge) {
                    $this->newLine();
                    $this->line("Charge #" . ($index + 1) . ":");
                    $this->table(
                        ['Campo', 'Valor'],
                        [
                            ['ID', $charge['id'] ?? 'N/A'],
                            ['Status', $charge['status'] ?? 'N/A'],
                            ['Paid At', $charge['paid_at'] ?? 'N/A'],
                            ['Criado em', $charge['created_at'] ?? 'N/A'],
                        ]
                    );
                    
                    if (isset($charge['amount'])) {
                        $amount = $charge['amount'];
                        $value = is_array($amount) ? ($amount['value'] ?? 0) : $amount;
                        $this->line("Valor: R$ " . number_format($value / 100, 2, ',', '.'));
                    }
                }
            }
            
            // Comparação com banco
            if ($payment) {
                $this->newLine();
                $this->info("🔍 Comparação:");
                $this->line(str_repeat("-", 60));
                
                $apiStatus = $data['charges'][0]['status'] ?? $data['status'] ?? null;
                $dbStatus = $payment->status;
                
                $this->line("Status no Banco: <fg=yellow>{$dbStatus}</>");
                $this->line("Status na API: <fg=yellow>{$apiStatus}</>");
                
                $shouldBePaid = in_array($apiStatus, ['PAID', 'AUTHORIZED', 'COMPLETED', 'AVAILABLE']);
                
                if ($shouldBePaid && $dbStatus !== 'PAID') {
                    $this->newLine();
                    $this->warn("⚠️  PROBLEMA: API indica PAID, mas banco indica {$dbStatus}");
                } elseif ($shouldBePaid && $dbStatus === 'PAID') {
                    $this->newLine();
                    $this->info("✅ Status correto em ambos");
                }
            }
            
        } catch (\Exception $e) {
            $this->error("Erro: " . $e->getMessage());
            $this->error("Trace: " . $e->getTraceAsString());
            return 1;
        }
        
        return 0;
    }
}

