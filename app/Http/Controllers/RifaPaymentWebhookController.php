<?php

namespace App\Http\Controllers;

use App\Models\RifaPayment;
use App\Models\RifaNumero;
use App\Models\RifaCompra;
use App\Models\RifaParticipante;
use App\Models\Rifa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use App\Mail\RifaCompraConfirmadaMail;

class RifaPaymentWebhookController extends Controller
{
    /**
     * Processar webhook de pagamento do PagBank
     */
    public function handle(Request $request)
    {
        try {
            \Log::info('Webhook de pagamento de rifa recebido', [
                'headers' => $request->headers->all(),
                'body' => $request->all()
            ]);
            
            // Verificar se é uma notificação válida do PagBank
            if (!$request->has('notificationCode') && !$request->has('id')) {
                \Log::warning('Webhook inválido: sem notificationCode ou id');
                return response()->json(['error' => 'Webhook inválido'], 400);
            }
            
            // Obter dados da notificação
            $notificationCode = $request->input('notificationCode');
            $orderId = $request->input('id');
            
            // Buscar pagamento pelo order_id
            $rifaPayment = RifaPayment::where('order_id', $orderId)->first();
            
            if (!$rifaPayment) {
                \Log::warning('Pagamento não encontrado', ['order_id' => $orderId]);
                return response()->json(['error' => 'Pagamento não encontrado'], 404);
            }
            
            // Consultar status do pagamento no PagBank
            $status = $this->consultarStatusPagamento($orderId);
            
            if (!$status) {
                \Log::error('Erro ao consultar status do pagamento', ['order_id' => $orderId]);
                return response()->json(['error' => 'Erro ao consultar status'], 500);
            }
            
            // Processar atualização do status
            $this->processarAtualizacaoStatus($rifaPayment, $status);
            
            return response()->json(['success' => true]);
            
        } catch (\Exception $e) {
            \Log::error('Erro no webhook de pagamento de rifa: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);
            
            return response()->json(['error' => 'Erro interno'], 500);
        }
    }
    
    /**
     * Consultar status do pagamento no PagBank
     */
    private function consultarStatusPagamento($orderId)
    {
        try {
            $response = \Http::withHeaders([
                'Authorization' => 'Bearer ' . env('PAGBANK_TOKEN'),
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ])->get((env('PAGBANK_SANDBOX') ? 'https://sandbox.api.pagseguro.com' : 'https://api.pagseguro.com') . '/orders/' . $orderId);
            
            if ($response->successful()) {
                return $response->json();
            }
            
            \Log::error('Erro ao consultar status no PagBank', [
                'order_id' => $orderId,
                'status' => $response->status(),
                'body' => $response->body()
            ]);
            
            return null;
            
        } catch (\Exception $e) {
            \Log::error('Exceção ao consultar status no PagBank: ' . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Processar atualização do status do pagamento
     */
    private function processarAtualizacaoStatus($rifaPayment, $statusData)
    {
        try {
            DB::beginTransaction();
            
            $statusAnterior = $rifaPayment->status;
            $novoStatus = $this->determinarStatus($statusData);
            
            // Extrair charge_id e paid_at de charges[0] se disponível
            $chargeId = null;
            $paidAt = null;
            
            if (isset($statusData['charges']) && is_array($statusData['charges']) && count($statusData['charges']) > 0) {
                $charge = $statusData['charges'][0];
                
                // Buscar ID da transação (UUID que aparece no comprovante)
                $transactionUuid = null;
                foreach ($charge as $key => $value) {
                    if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                        $keyLower = strtolower($key);
                        if (stripos($keyLower, 'transaction') !== false || 
                            stripos($keyLower, 'payment') !== false ||
                            (stripos($keyLower, 'id') !== false && stripos($keyLower, 'charge') === false)) {
                            $transactionUuid = $value;
                            break;
                        }
                    }
                    
                    // Buscar recursivamente em arrays
                    if (is_array($value)) {
                        $found = $this->buscarTransactionIdRecursivo($value);
                        if ($found) {
                            $transactionUuid = $found;
                            break;
                        }
                    }
                }
                
                // Se não encontrou UUID, usar charges[0].id como fallback
                $chargeId = $transactionUuid ?: ($charge['id'] ?? null);
                
                // Extrair paid_at se disponível
                if (isset($charge['paid_at']) && !empty($charge['paid_at'])) {
                    try {
                        $paidAt = \Carbon\Carbon::parse($charge['paid_at']);
                    } catch (\Exception $e) {
                        \Log::warning('Não foi possível parsear paid_at do webhook', [
                            'paid_at' => $charge['paid_at'],
                            'payment_id' => $rifaPayment->id
                        ]);
                    }
                }
            }
            
            // Se não tiver paid_at na charge, usar now() para PAID
            if ($novoStatus === 'PAID' && !$paidAt) {
                $paidAt = now();
            }
            
            // Preparar dados de atualização
            $updateData = [
                'status' => $novoStatus,
                'payment_data' => $statusData,
                'paid_at' => $paidAt
            ];
            
            // Adicionar charge_id se disponível
            if ($chargeId) {
                $updateData['charge_id'] = $chargeId;
            }
            
            // Atualizar dados do pagamento
            $rifaPayment->update($updateData);
            
            // Se pagamento foi confirmado, processar compra
            if ($novoStatus === 'PAID' && $statusAnterior !== 'PAID') {
                $this->processarCompraConfirmada($rifaPayment);
            }
            
            // Se pagamento foi cancelado/expirado, liberar números
            if (in_array($novoStatus, ['CANCELLED', 'EXPIRED']) && $statusAnterior === 'PENDING') {
                $this->liberarNumerosReservados($rifaPayment);
            }
            
            DB::commit();
            
            \Log::info('Status do pagamento atualizado', [
                'payment_id' => $rifaPayment->id,
                'reference_id' => $rifaPayment->reference_id,
                'status_anterior' => $statusAnterior,
                'novo_status' => $novoStatus
            ]);
            
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Erro ao processar atualização de status: ' . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Determinar status do pagamento baseado na resposta do PagBank
     */
    private function determinarStatus($statusData)
    {
        // Verificar status dos QR codes (PIX)
        if (isset($statusData['qr_codes']) && is_array($statusData['qr_codes'])) {
            foreach ($statusData['qr_codes'] as $qrCode) {
                if (isset($qrCode['status'])) {
                    switch ($qrCode['status']) {
                        case 'PAID':
                            return 'PAID';
                        case 'CANCELLED':
                            return 'CANCELLED';
                        case 'EXPIRED':
                            return 'EXPIRED';
                    }
                }
            }
        }
        
        // Verificar status das charges (cartão)
        if (isset($statusData['charges']) && is_array($statusData['charges'])) {
            foreach ($statusData['charges'] as $charge) {
                if (isset($charge['status'])) {
                    switch ($charge['status']) {
                        case 'PAID':
                            return 'PAID';
                        case 'CANCELLED':
                            return 'CANCELLED';
                        case 'EXPIRED':
                            return 'EXPIRED';
                    }
                }
            }
        }
        
        return 'PENDING';
    }
    
    /**
     * Processar compra confirmada
     */
    private function processarCompraConfirmada($rifaPayment)
    {
        try {
            // Marcar números como vendidos
            RifaNumero::where('rifa_id', $rifaPayment->rifa_id)
                ->whereIn('numero', $rifaPayment->numeros_selecionados)
                ->update([
                    'status' => 'vendido',
                    'participante_id' => $rifaPayment->participante_id,
                    'comprado_em' => now()
                ]);
            
            // Nota: RifaCompra usa payment_id (tabela payments), não rifa_payment_id
            // Como o sistema atual usa principalmente rifa_payments, não criamos RifaCompra aqui
            // Se necessário, criar manualmente ou ajustar a estrutura da tabela rifa_compras
            // RifaCompra::create([
            //     'rifa_id' => $rifaPayment->rifa_id,
            //     'participante_id' => $rifaPayment->participante_id,
            //     'payment_id' => null, // Precisa de um Payment, não RifaPayment
            //     'numeros' => $rifaPayment->numeros_selecionados,
            //     'valor_total' => $rifaPayment->amount,
            //     'status' => 'pago'
            // ]);
            
            // Buscar dados da rifa e participante para enviar e-mail
            $rifa = Rifa::find($rifaPayment->rifa_id);
            $participante = RifaParticipante::find($rifaPayment->participante_id);
            
            // Enviar e-mail de comprovante
            if ($rifa && $participante) {
                try {
                    Mail::to($participante->email)->send(new RifaCompraConfirmadaMail(
                        $rifaPayment,
                        $rifa,
                        $participante
                    ));
                    
                    \Log::info('E-mail de comprovante enviado via webhook:', [
                        'payment_id' => $rifaPayment->id,
                        'participante_id' => $participante->id,
                        'email' => $participante->email,
                        'rifa_id' => $rifa->id
                    ]);
                } catch (\Exception $e) {
                    \Log::error('Erro ao enviar e-mail de comprovante via webhook: ' . $e->getMessage());
                }
            }
            
            \Log::info('Compra confirmada processada', [
                'payment_id' => $rifaPayment->id,
                'rifa_id' => $rifaPayment->rifa_id,
                'participante_id' => $rifaPayment->participante_id,
                'numeros_comprados' => $rifaPayment->numeros_selecionados,
                'valor_total' => $rifaPayment->amount
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao processar compra confirmada: ' . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Liberar números reservados
     */
    private function liberarNumerosReservados($rifaPayment)
    {
        try {
            // Marcar números como disponíveis novamente
            RifaNumero::where('rifa_id', $rifaPayment->rifa_id)
                ->whereIn('numero', $rifaPayment->numeros_selecionados)
                ->update([
                    'status' => 'disponivel',
                    'participante_id' => null,
                    'data_compra' => null
                ]);
            
            \Log::info('Números liberados', [
                'payment_id' => $rifaPayment->id,
                'rifa_id' => $rifaPayment->rifa_id,
                'numeros_liberados' => $rifaPayment->numeros_selecionados
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao liberar números: ' . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Buscar recursivamente por ID de transação (UUID) na estrutura de dados
     */
    private function buscarTransactionIdRecursivo($data, $maxDepth = 5, $currentDepth = 0)
    {
        if ($currentDepth >= $maxDepth) {
            return null;
        }
        
        foreach ($data as $key => $value) {
            if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                // Verificar se não é um campo genérico
                $keyLower = strtolower($key);
                if (stripos($keyLower, 'id') !== false || 
                    stripos($keyLower, 'transaction') !== false ||
                    stripos($keyLower, 'payment') !== false ||
                    stripos($keyLower, 'charge') !== false) {
                    return $value;
                }
            }
            
            if (is_array($value)) {
                $found = $this->buscarTransactionIdRecursivo($value, $maxDepth, $currentDepth + 1);
                if ($found) {
                    return $found;
                }
            }
        }
        
        return null;
    }
}
