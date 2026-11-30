<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Admin\KycController;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

use Inertia\Inertia;

class EmailVerificationController extends Controller
{
    /**
     * Exibe a página exclusiva de validação de e-mail obrigatória.
     */
    public function show(Request $request)
    {
        $user = $request->user();

        // Se já estiver verificado, redireciona diretamente para o escritório virtual
        if ($user && ($user->email_verified || !empty($user->email_verified_at))) {
            return redirect()->route('escritorio-virtual');
        }

        return Inertia::render('Auth/VerifyEmailRequired', [
            'email' => $user?->email,
            'name' => $user?->name,
        ]);
    }

    /**
     * Envia ou reenvia a notificação com link e código numérico.
     */
    public function resend(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->email_verified || $user->email_verified_at) {
            return response()->json([
                'success' => true,
                'already_verified' => true,
                'message' => 'Seu e-mail já foi verificado anteriormente.'
            ]);
        }

        $result = $user->sendEmailVerificationNotification();

        if (!empty($result['smtp_error'])) {
            return response()->json([
                'success' => false,
                'smtp_error' => true,
                'message' => $result['message'],
            ], 422);
        }

        // Registrar notificações no sistema
        try {
            NotificationService::notify(
                $user,
                'kyc.email.initiated',
                'Verificação de E-mail Enviada ✉️',
                'Um código e link de validação foram enviados para o seu e-mail.',
                'Segurança',
                'medium'
            );
        } catch (\Throwable $e) {
            Log::warning("Erro ao gerar notificação interna de envio de verificação: " . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Código de verificação enviado com sucesso para o seu e-mail! Verifique sua caixa de entrada e spam.'
        ]);
    }

    /**
     * Valida o código numérico de 6 dígitos digitado pelo usuário na tela.
     */
    public function verifyCode(Request $request): JsonResponse
    {
        $request->validate([
            'code' => ['required', 'string', 'size:6']
        ]);

        $user = $request->user();
        $code = trim($request->input('code'));

        if ($user->email_verified || $user->email_verified_at) {
            return response()->json([
                'success' => true,
                'already_verified' => true,
                'message' => 'Seu e-mail já está validado.'
            ]);
        }

        if (empty($user->email_verification_code) || $user->email_verification_code !== $code) {
            return response()->json([
                'success' => false,
                'message' => 'Código de verificação incorreto. Por favor, confira os números digitados.'
            ], 422);
        }

        if ($user->email_verification_code_expires_at && $user->email_verification_code_expires_at->isPast()) {
            return response()->json([
                'success' => false,
                'message' => 'Este código expirou. Clique em "Reenviar Código" para receber um novo.'
            ], 422);
        }

        // Sucesso na validação
        $user->update([
            'email_verified' => true,
            'email_verified_at' => now(),
            'email_verification_code' => null,
            'email_verification_code_expires_at' => null,
        ]);

        // Credita pontuação no KYC e notifica
        try {
            NotificationService::notify(
                $user,
                'kyc.email.verified',
                'E-mail Validado com Sucesso! ✅',
                'Seu e-mail foi validado com sucesso e você acumulou +10 pontos no KYC da plataforma.',
                'Segurança',
                'high'
            );
            KycController::checkWithdrawalInitiation($user);
        } catch (\Throwable $e) {
            Log::warning("Erro ao disparar pós-validação de e-mail para user #{$user->id}: " . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'E-mail validado com sucesso! Bem-vindo à compositor.top.'
        ]);
    }

    /**
     * Permite que o frontend faça polling leve e silencioso para detectar
     * quando o usuário clicou no link de verificação pelo celular ou outra aba.
     */
    public function checkStatus(Request $request): JsonResponse
    {
        $user = $request->user();
        $verified = (bool) ($user && ($user->email_verified || $user->email_verified_at));

        return response()->json([
            'verified' => $verified,
            'email' => $user?->email,
        ]);
    }

    /**
     * Permite ao usuário corrigir seu e-mail caso tenha digitado errado no cadastro.
     */
    public function updateEmail(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'email' => ['required', 'string', 'email:rfc,dns', 'max:255', 'unique:users,email,' . $user->id]
        ], [
            'email.required' => 'Informe o novo endereço de e-mail.',
            'email.email' => 'Informe um formato de e-mail válido.',
            'email.unique' => 'Este endereço de e-mail já está sendo utilizado em outra conta.',
        ]);

        $newEmail = trim($request->input('email'));
        $user->email = $newEmail;
        $user->email_verified = false;
        $user->email_verified_at = null;
        $user->save();

        // Envia imediatamente a verificação para o novo endereço
        $result = $user->sendEmailVerificationNotification();

        return response()->json([
            'success' => true,
            'email' => $newEmail,
            'smtp_error' => !empty($result['smtp_error']),
            'message' => !empty($result['smtp_error']) 
                ? 'E-mail atualizado, porém o servidor não conseguiu entregar a mensagem. Verifique se o endereço é válido.'
                : 'E-mail atualizado com sucesso! Enviamos um novo link e código de validação.'
        ]);
    }
}
