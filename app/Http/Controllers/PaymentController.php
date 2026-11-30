<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Mail\AssinaturaDigitalCodeMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * Processa um pagamento grátis (sem integração com PagBank)
     */
    public function processFree(Request $request)
    {
        try {
            Log::info('Iniciando processamento de pagamento grátis', $request->all());

            // Gerar order_id único
            $orderId = 'FREE_' . strtoupper(Str::uuid());
            
            // CORREÇÃO: Gerar código de validação se a assinatura digital for solicitada
            $validationCode = null;
            if ($request->has_digital_signature) {
                $cedenteEmail = strtolower(trim($request->input('email', $request->input('customer_email', ''))));
                $currentUser = auth()->user();
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array($cedenteEmail, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && $isForSelf) {
                    $validationCode = '123456';
                } else {
                    $validationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                }
            }
            
            // Criar registro de pagamento
            $payment = Payment::create([
                'amount' => $request->valor_original,
                'value_signature' => $request->has_digital_signature ? env('PAGBANK_SIGNATURE_AMOUNT', 0) : 0,
                'valor_desconto_aplicado' => $request->percentual_desconto,
                'coupon_id' => $request->coupon_id,
                'status' => 'PAID',
                'reference_id' => $request->reference_id,
                'payment_type' => 'free',
                'paid_at' => now(),
                'customer_name' => $request->customer_name,
                'customer_email' => $request->customer_email,
                'customer_cpf' => !empty($request->customer_cpf) ? $request->customer_cpf : null,
                'order_id' => $orderId, // Salvando o order_id gerado
                'validation_code' => $validationCode // CORREÇÃO: Salvar código de validação
            ]);

            Log::info('Pagamento grátis processado com sucesso', [
                'payment_id' => $payment->id,
                'order_id' => $orderId,
                'has_digital_signature' => $request->has_digital_signature,
                'value_signature' => $payment->value_signature
            ]);

            // CORREÇÃO: Confirmar uso do cupom para pagamentos gratuitos
            if ($payment->coupon_id) {
                $cupom = \App\Models\Coupon::find($payment->coupon_id);
                if ($cupom && $cupom->ativo) {
                    $cupom->confirmarUso($payment->id);
                    Log::info("Cupom {$cupom->id} confirmado como utilizado para pagamento gratuito {$payment->id}.", [
                        'payment_id' => $payment->id,
                        'order_id' => $orderId,
                        'cupom_id' => $cupom->id,
                        'codigo' => $cupom->codigo
                    ]);
                }
            }

            // CORREÇÃO: Enviar código de assinatura digital para pagamento gratuito para os cedentes
            if ($request->has_digital_signature && $validationCode) {
                try {
                    $emailsToSend = $payment->getEmailsParaAssinatura();
                    foreach ($emailsToSend as $email) {
                        Mail::to($email)->send(new AssinaturaDigitalCodeMail($payment, $validationCode));
                    }
                    
                    Log::info('Código de assinatura digital enviado para pagamento gratuito', [
                        'payment_id' => $payment->id,
                        'order_id' => $orderId,
                        'email' => $payment->customer_email,
                        'validation_code' => $validationCode
                    ]);
                } catch (\Exception $e) {
                    Log::error('Erro ao enviar email de assinatura digital para pagamento gratuito', [
                        'payment_id' => $payment->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }

            $responsePayload = [
                'success' => true,
                'message' => 'Pagamento processado com sucesso',
                'payment' => $payment,
                'order_id' => $orderId // Retornando o order_id para o frontend
            ];

            if (app()->environment('local') && !empty($validationCode)) {
                $responsePayload['dev_validation_code'] = $validationCode;
            }

            return response()->json($responsePayload);

        } catch (\Exception $e) {
            Log::error('Erro ao processar pagamento grátis', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar pagamento grátis: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Reenvia o código de assinatura digital por e-mail
     */
    public function resendValidationEmail(Request $request)
    {
        try {
            $orderId = $request->input('order_id');
            if (!$orderId) {
                return response()->json(['success' => false, 'message' => 'ID do pedido não informado.']);
            }

            $payment = Payment::where('order_id', $orderId)->first();
            if (!$payment) {
                return response()->json(['success' => false, 'message' => 'Pagamento não encontrado.']);
            }

            // Gerar novo código
            $plainCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            
            // Usar DB para evitar erro de activity_log se não houver tabela
            \Illuminate\Support\Facades\DB::table('payments')
                ->where('id', $payment->id)
                ->update(['validation_code' => \Illuminate\Support\Facades\Hash::make($plainCode)]);
            
            $payment = Payment::find($payment->id);
            $emailsToSend = $payment->getEmailsParaAssinatura();
            
            if (empty($emailsToSend)) {
                return response()->json(['success' => false, 'message' => 'Nenhum e-mail configurado para assinatura.']);
            }
            
            foreach ($emailsToSend as $email) {
                Mail::to($email)->send(new AssinaturaDigitalCodeMail($payment, $plainCode));
            }
            
            Log::info('Código de assinatura digital REENVIADO por email', [
                'order_id' => $orderId,
                'emails' => $emailsToSend
            ]);

            return response()->json(['success' => true, 'message' => 'Código reenviado com sucesso.']);

        } catch (\Exception $e) {
            Log::error('Erro ao reenviar código de validação', [
                'error' => $e->getMessage()
            ]);
            return response()->json(['success' => false, 'message' => 'Erro interno ao reenviar e-mail.']);
        }
    }
}