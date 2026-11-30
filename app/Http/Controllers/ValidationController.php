<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Services\EmailValidationAttemptService;
use App\Services\ValidationCodeService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class ValidationController extends Controller
{
    private $attemptService;
    private $codeService;

    public function __construct()
    {
        $this->attemptService = new EmailValidationAttemptService();
        $this->codeService = new ValidationCodeService();
    }

    /**
     * Registrar tentativa de validação por email
     */
    public function recordEmailAttempt(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'payment_id' => 'required|integer|exists:payments,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $email = $request->input('email');
            $paymentId = $request->input('payment_id');

            // Gerar novo código para esta tentativa
            $newCode = $this->codeService->updateValidationCode($paymentId);

            // Registrar tentativa
            $attemptInfo = $this->attemptService->recordEmailAttempt($email, $paymentId);

            Log::info('Tentativa de email registrada e código atualizado', [
                'email' => $email,
                'payment_id' => $paymentId,
                'new_code' => $newCode,
                'attempt_info' => $attemptInfo
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Tentativa registrada com sucesso',
                'attempt_info' => $attemptInfo,
                'new_code' => $newCode
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao registrar tentativa de email', [
                'error' => $e->getMessage(),
                'email' => $request->input('email'),
                'payment_id' => $request->input('payment_id')
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Verificar status das tentativas e disponibilidade de SMS
     */
    public function getValidationStatus(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'payment_id' => 'required|integer|exists:payments,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $email = $request->input('email');
            $paymentId = $request->input('payment_id');

            $attemptInfo = $this->attemptService->getAttemptInfo($email, $paymentId);
            $payment = Payment::find($paymentId);

            return response()->json([
                'success' => true,
                'attempt_info' => $attemptInfo,
                'current_code' => $payment->validation_code ?? null,
                'payment_status' => $payment->status ?? null
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao obter status de validação', [
                'error' => $e->getMessage(),
                'email' => $request->input('email'),
                'payment_id' => $request->input('payment_id')
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Validar código inserido pelo usuário
     */
    public function validateCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'code' => 'required|string|size:6',
            'payment_id' => 'required|integer|exists:payments,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $email = $request->input('email');
            $code = $request->input('code');
            $paymentId = $request->input('payment_id');

            // Verificar se o código é válido
            $payment = $this->codeService->validateCode($email, $code);

            if ($payment && $payment->id == $paymentId) {
                // Código válido - marcar como validado
                $payment->signature_validated_at = now();
                $payment->validation_code = null; // Limpar código usado
                $payment->save();

                // Resetar tentativas
                $this->attemptService->resetAttempts($email, $paymentId);

                // ✅ REGERAR PDF COM O CARIMBO DE ASSINATURA EMBUTIDO
                try {
                    $contratos = \App\Models\Contrato::where('pagamento_id', $payment->id)
                        ->where('arquivo', '!=', 'pendente.pdf')
                        ->get();
                    
                    foreach ($contratos as $contrato) {
                        $dadosEstatico = $contrato->dados_adicionais ?? [];
                        
                        // Preparar dados do carimbo
                        $dadosAssinatura = [
                            'data_assinatura' => \Carbon\Carbon::parse($payment->signature_validated_at)->format('d/m/Y H:i:s') . '-0300',
                            'ip' => $payment->signature_ip,
                            'hash256' => hash('sha256', $payment->id . $payment->created_at),
                            'validador_url' => 'https://validar.compositor.top/assinatura'
                        ];

                        // Gerar HTML do carimbo de assinatura digital
                        $parserService = new \App\Services\LegalParserService();
                        $parserData = [
                            'protocolo' => 'AUT-' . date('Y', strtotime($dadosAssinatura['data_assinatura'])) . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT),
                            'hash_assinatura' => $dadosAssinatura['hash256'],
                            'data_assinatura_formatada' => $dadosAssinatura['data_assinatura'],
                            'ip_address' => $dadosAssinatura['ip'] ?? '---',
                            'cedente_nome' => $contrato->cedente_nome ?? '',
                            'cedente_cpf' => $contrato->cedente_cpf ?? '',
                            'is_liberafacil' => true,
                        ];
                        $assinaturaHtml = $parserService->getSignatureTemplate($parserData, 'release');

                        $dadosEstatico['temAssinaturaDigital'] = true;
                        $dadosEstatico['dadosAssinatura'] = $dadosAssinatura;
                        $dadosEstatico['assinaturaHtml'] = $assinaturaHtml;

                        $dadosEstatico['cedente']['nome'] = $contrato->cedente_nome ?? $dadosEstatico['cedente']['nome'] ?? '';
                        $dadosEstatico['cedente']['cpf'] = $contrato->cedente_cpf ?? $dadosEstatico['cedente']['cpf'] ?? '';
                        $dadosEstatico['obra']['titulo'] = $contrato->titulo ?? $dadosEstatico['obra']['titulo'] ?? '';
                        $dadosEstatico['is_liberafacil'] = true;
                        
                        $viewHtml = view('contratos.liberacao_completo', $dadosEstatico)->render();
                        
                        if (!file_exists(storage_path('app/temp'))) {
                            mkdir(storage_path('app/temp'), 0777, true);
                        }
                        
                        $mpdf = new \Mpdf\Mpdf([
                            'format' => 'A4',
                            'tempDir' => storage_path('app/temp'),
                            'margin_header' => 0,
                            'margin_footer' => 0,
                            'margin_top' => 38,
                            'margin_bottom' => 15,
                            'margin_left' => 15,
                            'margin_right' => 15,
                        ]);
                $mpdf->shrink_tables_to_fit = 0;
                        $mpdf->WriteHTML($viewHtml);
                        $pdfContent = $mpdf->Output('', 'S');
                        
                        // Atualizar hash do PDF (calculado sobre o PDF legível original)
                        $hashMd5 = md5($pdfContent);
                        $hashSha256 = hash('sha256', $pdfContent);
                        $hashSha512 = hash('sha512', $pdfContent);

                        // Criptografar e guardar no disco privado
                        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
                        $privateDir = storage_path('app/private/contratos');
                        if (!file_exists($privateDir)) {
                            mkdir($privateDir, 0755, true);
                        }
                        $targetPath = $privateDir . '/' . $contrato->arquivo;
                        $encService->encryptRawString($pdfContent, $targetPath, [
                            'mime' => 'application/pdf',
                            'ext' => 'pdf',
                            'contrato_id' => $contrato->id,
                        ]);

                        if (\Illuminate\Support\Facades\Storage::disk('public')->exists('contratos/' . $contrato->arquivo)) {
                            \Illuminate\Support\Facades\Storage::disk('public')->delete('contratos/' . $contrato->arquivo);
                        }

                        \Illuminate\Support\Facades\DB::table('documents')->where('payment_id', $payment->id)->update([
                            'hashmd5' => $hashMd5,
                            'hash256' => $hashSha256,
                            'hash512' => $hashSha512
                        ]);
                    }
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Erro ao regerar PDF após validação de SMS: ' . $e->getMessage());
                }

                Log::info('Código validado com sucesso', [
                    'email' => $email,
                    'payment_id' => $paymentId,
                    'code' => $code
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Código validado com sucesso',
                    'validated_at' => $payment->signature_validated_at
                ]);

            } else {
                Log::warning('Código inválido fornecido', [
                    'email' => $email,
                    'payment_id' => $paymentId,
                    'provided_code' => $code
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Código inválido ou expirado'
                ], 400);
            }

        } catch (\Exception $e) {
            Log::error('Erro ao validar código', [
                'error' => $e->getMessage(),
                'email' => $request->input('email'),
                'payment_id' => $request->input('payment_id')
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Obter estatísticas de validação (para debug/admin)
     */
    public function getValidationStats()
    {
        try {
            $stats = $this->codeService->getCodeStats();

            return response()->json([
                'success' => true,
                'stats' => $stats
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao obter estatísticas de validação', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
} 