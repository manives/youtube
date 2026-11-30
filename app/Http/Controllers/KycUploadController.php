<?php

namespace App\Http\Controllers;

use App\Services\Security\EncryptedDocumentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class KycUploadController extends Controller
{
    public function __construct(
        protected EncryptedDocumentService $documentService
    ) {}

    /**
     * Upload do documento do usuário (RG/CNH - Frente e Verso) com criptografia AES-256 no storage
     */
    public function uploadDocument(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401, 'Não autenticado');
        }
        
        $request->validate([
            'document_type' => 'required|string|in:RG,CNH',
            'front' => 'required|file|mimes:jpeg,png,jpg,webp|max:10240', // 10MB
            'back' => 'required|file|mimes:jpeg,png,jpg,webp|max:10240',
        ]);

        $userId = $user->id;
        $frontFile = $request->file('front');
        $backFile = $request->file('back');
        
        // Criptografa e armazena os arquivos de forma privada e segura
        $frontPath = $this->documentService->encryptAndStore($frontFile, $userId, 'doc_front');
        $backPath = $this->documentService->encryptAndStore($backFile, $userId, 'doc_back');

        // Deleta os arquivos privados anteriores se existirem (inclusive legados)
        if ($user->document_front_path && $user->document_front_path !== $frontPath) {
            $this->documentService->deleteFile($user->document_front_path);
        }
        if ($user->document_back_path && $user->document_back_path !== $backPath) {
            $this->documentService->deleteFile($user->document_back_path);
        }
        
        $user->update([
            'document_type' => $request->document_type,
            'document_front_path' => $frontPath,
            'document_back_path' => $backPath,
            'document_status' => 'PENDING_REVIEW'
        ]);
        
        // Notificação para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.document.initiated',
            'Documento de Identidade Enviado! 📄',
            "Seus documentos ({$request->document_type}) foram recebidos e estão em análise.",
            'Segurança',
            'medium'
        );

        // Notificação para administradores
        \App\Services\NotificationService::notifyAdmins(
            'kyc.document.initiated_admin',
            'Fase KYC Iniciada: Documentos 📄',
            "O usuário {$user->name} enviou documentos de identificação ({$request->document_type}) para análise."
        );
        
        // Registrar log de auditoria seguro (sem expor CPF ou caminhos internos)
        Log::info("Usuário {$user->id} enviou os documentos de KYC ({$request->document_type}) criptografados com sucesso.", [
            'user_id' => $user->id,
            'ip' => $request->ip(),
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Documentos enviados com sucesso para análise!'
        ]);
    }
    
    /**
     * Upload de selfie do usuário com criptografia AES-256 no storage
     */
    public function uploadSelfie(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401, 'Não autenticado');
        }
        
        $request->validate([
            'selfie' => 'required|file|mimes:jpeg,png,jpg,webp,mp4,webm,quicktime,ogg,mov,3gp|max:25600', // 25MB
        ]);

        $userId = $user->id;
        $selfieFile = $request->file('selfie');
        
        // Criptografa e armazena a selfie/vídeo com streaming seguro
        $selfiePath = $this->documentService->encryptAndStore($selfieFile, $userId, 'selfie');

        // Deleta selfie privada anterior se existir
        if ($user->selfie_path && $user->selfie_path !== $selfiePath) {
            $this->documentService->deleteFile($user->selfie_path);
        }
        
        $user->update([
            'selfie_path' => $selfiePath,
            'selfie_status' => 'PENDING_REVIEW'
        ]);
        
        // Notificação para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.selfie.initiated',
            'Vídeo de Identidade Enviado! 🤳',
            'Seu vídeo/selfie de conformidade foi recebido e está em análise humana.',
            'Segurança',
            'medium'
        );

        // Notificação para administradores
        \App\Services\NotificationService::notifyAdmins(
            'kyc.selfie.initiated_admin',
            'Fase KYC Iniciada: Vídeo de Identidade 🤳',
            "O usuário {$user->name} enviou um vídeo/selfie de conformidade para análise."
        );
        
        Log::info("Usuário {$user->id} enviou o vídeo/selfie de KYC criptografado com sucesso.", [
            'user_id' => $user->id,
            'ip' => $request->ip(),
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Vídeo de identificação enviado com sucesso!'
        ]);
    }
    
    /**
     * Gera o código do WhatsApp para validação manual do telefone
     */
    public function generatePhoneCode(Request $request)
    {
        $request->validate([
            'phone' => ['required', 'string', new \App\Rules\CellPhoneValidation()],
        ]);

        $user = Auth::user();
        
        $rawPhone = $request->phone;
        $digits = preg_replace('/\D/', '', $rawPhone);
        while (strlen($digits) > 11 && str_starts_with($digits, '55')) {
            $digits = substr($digits, 2);
        }
        if (strlen($digits) >= 10 && str_starts_with($digits, '55')) {
            $thirdDigit = $digits[2] ?? '';
            if (in_array($thirdDigit, ['1', '2', '3', '4', '6', '7', '8'])) {
                $digits = substr($digits, 2);
            }
        }
        if (strlen($digits) > 11) {
            $digits = substr($digits, 0, 11);
        }
        $formattedPhone = $digits ? ('+55' . $digits) : $rawPhone;
        
        $code = 'VALIDAR ' . $user->id . '-' . rand(100000, 999999);
        
        $user->update([
            'phone' => $formattedPhone,
            'phone_validation_code' => $code,
            'phone_verified' => false,
            'phone_verified_at' => null
        ]);
        
        // Notificação para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.phone.initiated',
            'Validação de WhatsApp Iniciada 💬',
            "Código de verificação {$code} gerado. Envie para o WhatsApp oficial para validar o número.",
            'Segurança',
            'medium'
        );

        // Notificação para administradores
        \App\Services\NotificationService::notifyAdmins(
            'kyc.phone.initiated_admin',
            'Fase KYC Iniciada: WhatsApp 💬',
            "O usuário {$user->name} solicitou um código de validação de WhatsApp."
        );
        
        \Log::info("Usuário {$user->id} solicitou código de validação de telefone: {$code}");
        
        $supportWhatsapp = \App\Models\Setting::getValue('whatsapp_suporte', \App\Models\Setting::getValue('support_whatsapp', '5571988855400', 'geral'), 'geral') ?: '5571988855400';
        $supportWhatsappClean = preg_replace('/\D/', '', $supportWhatsapp);

        return response()->json([
            'success' => true,
            'code' => $code,
            'support_whatsapp' => $supportWhatsappClean,
            'message' => 'Código de verificação gerado com sucesso! Envie a mensagem para o WhatsApp oficial.'
        ]);
    }

    /**
     * Retorna o status atual da validação do telefone do usuário autenticado em tempo real.
     */
    public function phoneStatus(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado'], 401);
        }

        $user->refresh();

        $supportWhatsapp = \App\Models\Setting::getValue('whatsapp_suporte', \App\Models\Setting::getValue('support_whatsapp', '5571988855400', 'geral'), 'geral') ?: '5571988855400';
        $supportWhatsappClean = preg_replace('/\D/', '', $supportWhatsapp);

        return response()->json([
            'success' => true,
            'phone' => $user->phone,
            'phone_code' => $user->phone_validation_code,
            'phone_verified' => (bool) ($user->phone_verified || $user->phone_verified_at),
            'support_whatsapp' => $supportWhatsappClean,
        ]);
    }

    /**
     * Exibe o documento do próprio usuário autenticado de forma segura e decriptada on-the-fly.
     */
    public function viewMyDocument(Request $request, string $side)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401, 'Não autenticado.');
        }

        if (!in_array($side, ['front', 'back'])) {
            abort(400, 'Lado do documento inválido.');
        }

        $path = ($side === 'front') ? $user->document_front_path : $user->document_back_path;

        if (!$path || !Storage::disk('local')->exists($path)) {
            abort(404, 'Arquivo de documento não encontrado.');
        }

        Log::info("Usuário {$user->id} visualizou seu próprio documento KYC ({$side}).", [
            'user_id' => $user->id,
            'side' => $side,
            'ip' => $request->ip(),
        ]);

        return $this->documentService->streamResponse($path, $request);
    }

    /**
     * Exibe a selfie do próprio usuário autenticado de forma segura e decriptada on-the-fly.
     */
    public function viewMySelfie(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            abort(401, 'Não autenticado.');
        }

        $path = $user->selfie_path;

        if (!$path || !Storage::disk('local')->exists($path)) {
            abort(404, 'Selfie não encontrada.');
        }

        Log::info("Usuário {$user->id} visualizou sua selfie KYC.", [
            'user_id' => $user->id,
            'ip' => $request->ip(),
        ]);

        return $this->documentService->streamResponse($path, $request);
    }
}

