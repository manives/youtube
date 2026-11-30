<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformNotification;
use App\Models\User;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class KycController extends Controller
{
    public function __construct(
        protected EncryptedDocumentService $documentService
    ) {}
    /**
     * Exibe a lista de verificação de KYC para os operadores/admins.
     */
    public function index(Request $request)
    {
        $query = User::query();
        
        // Filtros
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('id', $search)
                  ->orWhere('cpf', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }
        
        if ($request->filled('status')) {
            $status = $request->status;
            if ($status === 'PENDING_REVIEW') {
                $query->where(function($q) {
                    $q->where('document_status', 'PENDING_REVIEW')
                      ->orWhere('selfie_status', 'PENDING_REVIEW')
                      ->orWhere(function($sub) {
                          // Usuários em processo de verificação com saques ainda pendentes de homologação
                          $sub->where('withdrawal_approved', 0)
                              ->where(function($active) {
                                  $active->whereNotNull('document_front_path')
                                         ->orWhereNotNull('selfie_path')
                                         ->orWhere('document_status', 'APPROVED')
                                         ->orWhere('selfie_status', 'APPROVED')
                                         ->orWhere('email_verified', 1)
                                         ->orWhereNotNull('email_verified_at')
                                         ->orWhere('phone_verified', 1)
                                         ->orWhere('cpf_verified', 1);
                              });
                      });
                });
            } elseif ($status === 'LOW_CONFIDENCE') {
                $query->whereRaw('(
                    IF(email_verified = 1 OR email_verified_at IS NOT NULL, 10, 0) +
                    IF(cpf_verified = 1, 20, 0) +
                    IF(phone_verified = 1 OR phone_verified_at IS NOT NULL, 10, 0) +
                    IF(document_front_path IS NOT NULL, 25, 0) +
                    IF(selfie_path IS NOT NULL, 25, 0) +
                    IF(withdrawal_approved = 1, 10, 0)
                ) < 40');
            } elseif ($status === 'MEDIUM_CONFIDENCE') {
                $query->whereRaw('(
                    IF(email_verified = 1 OR email_verified_at IS NOT NULL, 10, 0) +
                    IF(cpf_verified = 1, 20, 0) +
                    IF(phone_verified = 1 OR phone_verified_at IS NOT NULL, 10, 0) +
                    IF(document_front_path IS NOT NULL, 25, 0) +
                    IF(selfie_path IS NOT NULL, 25, 0) +
                    IF(withdrawal_approved = 1, 10, 0)
                ) BETWEEN 40 AND 69');
            } elseif ($status === 'HIGH_CONFIDENCE') {
                $query->whereRaw('(
                    IF(email_verified = 1 OR email_verified_at IS NOT NULL, 10, 0) +
                    IF(cpf_verified = 1, 20, 0) +
                    IF(phone_verified = 1 OR phone_verified_at IS NOT NULL, 10, 0) +
                    IF(document_front_path IS NOT NULL, 25, 0) +
                    IF(selfie_path IS NOT NULL, 25, 0) +
                    IF(withdrawal_approved = 1, 10, 0)
                ) >= 70');
            }
        }
        
        $users = $query->orderBy('id', 'desc')->paginate(15)->withQueryString();
        
        // Append dynamic attributes for each item in pagination
        $users->getCollection()->transform(function ($u) {
            return $u->append(['kyc_score', 'kyc_classification']);
        });
        
        return Inertia::render('Admin/Kyc/Index', [
            'users' => $users,
            'filters' => $request->all(['search', 'status'])
        ]);
    }
    
    /**
     * Retorna detalhes de um usuário específico para auditoria.
     */
    public function show(User $user)
    {
        $user->refresh();

        $recentPhoneCodes = PlatformNotification::where('receiver_id', $user->id)
            ->where('type', 'kyc.phone.initiated')
            ->orderBy('id', 'desc')
            ->take(5)
            ->get()
            ->map(function ($notification) {
                if (preg_match('/(VALIDAR\s+\d+-\d+)/i', $notification->message, $matches)) {
                    return [
                        'code' => $matches[1],
                        'created_at' => $notification->created_at ? $notification->created_at->format('d/m/Y H:i:s') : null,
                        'time_ago' => $notification->created_at ? $notification->created_at->diffForHumans() : null,
                    ];
                }
                return null;
            })
            ->filter()
            ->values();

        return response()->json([
            'success' => true,
            'user' => $user->append(['kyc_score', 'kyc_classification']),
            'recent_phone_codes' => $recentPhoneCodes
        ]);
    }

    /**
     * Valida manualmente o E-mail do usuário pelo painel administrativo.
     */
    public function verifyEmail(User $user)
    {
        $user->update([
            'email_verified' => true,
            'email_verified_at' => now(),
        ]);
        
        \Log::info("Operador " . auth()->id() . " validou manualmente o e-mail do usuário {$user->id}.");
        
        // Notificação de sucesso para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.email.verified',
            'E-mail Verificado! ✅',
            'Seu e-mail foi validado pela auditoria administrativa e você acumulou +10 pontos no KYC.',
            'Segurança',
            'high'
        );

        // Verifica se o usuário é elegível para a auditoria de saques
        self::checkWithdrawalInitiation($user);
        
        return response()->json([
            'success' => true,
            'message' => 'E-mail do usuário validado e homologado com sucesso!'
        ]);
    }
    
    /**
     * Valida manualmente o telefone/WhatsApp do usuário.
     */
    public function verifyPhone(User $user)
    {
        $user->update([
            'phone_verified' => true,
            'phone_verified_at' => now(),
            'phone_validation_code' => null
        ]);
        
        \Log::info("Operador " . auth()->id() . " validou o telefone do usuário {$user->id}.");
        
        // Notificação de sucesso para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.phone.verified',
            'WhatsApp Verificado! ✅',
            'Seu WhatsApp foi verificado com sucesso e você acumulou +10 pontos no KYC.',
            'Segurança',
            'high'
        );

        // Verifica se o usuário é elegível para a auditoria de saques
        self::checkWithdrawalInitiation($user);
        
        return response()->json([
            'success' => true,
            'message' => 'Telefone/WhatsApp verificado com sucesso!'
        ]);
    }
    
    /**
     * Valida matematicamente e verifica a exclusividade do CPF do usuário.
     */
    public function verifyCpf(User $user, Request $request)
    {
        $cpfInput = $request->input('cpf') ?? $user->cpf;
        $cpf = preg_replace('/\D/', '', $cpfInput);
        
        // Notificação de início para o usuário e administradores
        \App\Services\NotificationService::notify(
            $user,
            'kyc.cpf.initiated',
            'Verificação de CPF Iniciada 💳',
            'Sua verificação de CPF foi enviada e está sendo processada pelo sistema.',
            'Segurança',
            'medium'
        );

        \App\Services\NotificationService::notifyAdmins(
            'kyc.cpf.initiated_admin',
            'Fase KYC Iniciada: CPF 💳',
            "O usuário {$user->name} iniciou a verificação de CPF."
        );

        if (empty($cpf)) {
            \App\Services\NotificationService::notify(
                $user,
                'kyc.cpf.rejected',
                'CPF Inválido ❌',
                'Erro: Nenhum CPF foi informado ou o CPF está vazio.',
                'Segurança',
                'high'
            );

            return response()->json([
                'success' => false,
                'message' => 'Erro: Este usuário não possui CPF cadastrado!'
            ], 422);
        }
        
        // 1. Validação matemática dos dígitos verificadores
        if (!$this->validateCpfMath($cpf)) {
            \App\Services\NotificationService::notify(
                $user,
                'kyc.cpf.rejected',
                'CPF Inválido ❌',
                'Erro: O CPF informado é inválido matematicamente!',
                'Segurança',
                'high'
            );

            return response()->json([
                'success' => false,
                'message' => 'Erro: O CPF informado é inválido matematicamente!'
            ], 422);
        }
        
        // 2. Impedir duplicidade de CPF na plataforma
        $cpfHash = hash('sha256', $cpf);
        $exists = User::where('id', '!=', $user->id)
            ->where('cpf_hash', $cpfHash)
            ->exists();
            
        if ($exists) {
            \App\Services\NotificationService::notify(
                $user,
                'kyc.cpf.rejected',
                'CPF Inválido ❌',
                'Erro: Este CPF já está cadastrado em outra conta na plataforma!',
                'Segurança',
                'high'
            );

            return response()->json([
                'success' => false,
                'message' => 'Erro: Este CPF já está cadastrado em outra conta na plataforma!'
            ], 422);
        }
        
        $user->update([
            'cpf' => $cpf,
            'cpf_verified' => true,
            'cpf_hash' => $cpfHash
        ]);
        
        \Log::info("Operador " . auth()->id() . " validou o CPF do usuário {$user->id}.");
        
        // Notificação de sucesso para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.cpf.verified',
            'CPF Verificado! ✅',
            'Seu CPF foi validado com sucesso e você acumulou +20 pontos no KYC.',
            'Segurança',
            'high'
        );

        // Verifica se o usuário é elegível para a auditoria de saques
        self::checkWithdrawalInitiation($user);
        
        return response()->json([
            'success' => true,
            'message' => 'CPF verificado matematicamente e homologado com sucesso!'
        ]);
    }
    
    /**
     * Aprova os documentos enviados (RG/CNH).
     */
    public function approveDocument(User $user)
    {
        if (empty($user->document_front_path)) {
            return response()->json(['success' => false, 'message' => 'Erro: Nenhum documento enviado!'], 422);
        }
        
        $user->update([
            'document_status' => 'APPROVED',
            'document_rejection_reason' => null,
            'document_rejection_adjustment' => null,
        ]);
        
        \Log::info("Operador " . auth()->id() . " aprovou os documentos do usuário {$user->id}.");
        
        // Notificação de sucesso para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.document.approved',
            'Documento Aprovado! ✅',
            'Seus documentos de identificação foram aprovados. Você acumulou +25 pontos no KYC.',
            'Segurança',
            'high'
        );

        // Verifica se o usuário é elegível para a auditoria de saques
        self::checkWithdrawalInitiation($user);
        
        return response()->json([
            'success' => true,
            'message' => 'Documentos de identificação aprovados com sucesso!'
        ]);
    }
    
    /**
     * Rejeita os documentos enviados com motivo e orientação de ajuste.
     */
    public function rejectDocument(Request $request, User $user)
    {
        $validated = $request->validate([
            'reason' => 'required|string|max:500',
            'adjustment' => 'nullable|string|max:1000',
        ]);

        $reason = trim($validated['reason']);
        $adjustment = !empty($validated['adjustment']) ? trim($validated['adjustment']) : null;

        // Deleta arquivos do storage privado para segurança
        if ($user->document_front_path) {
            $this->documentService->deleteFile($user->document_front_path);
        }
        if ($user->document_back_path) {
            $this->documentService->deleteFile($user->document_back_path);
        }
        
        $user->update([
            'document_status' => 'REJECTED',
            'document_front_path' => null,
            'document_back_path' => null,
            'document_rejection_reason' => $reason,
            'document_rejection_adjustment' => $adjustment,
        ]);
        
        \Log::warning("Operador " . auth()->id() . " rejeitou os documentos do usuário {$user->id}. Motivo: {$reason}");
        
        // Dispara as 3 vias de notificação (Sino Interno, E-mail com orientações, Web Push)
        \App\Services\NotificationService::notifyKycRejected(
            $user,
            $reason,
            $adjustment,
            $user->document_type ?: 'Documento de Identidade'
        );
        
        return response()->json([
            'success' => true,
            'message' => 'Documentação rejeitada com sucesso! O usuário foi notificado com as instruções de ajuste.'
        ]);
    }
    
    /**
     * Aprova a selfie enviada.
     */
    public function approveSelfie(User $user)
    {
        if (empty($user->selfie_path)) {
            return response()->json(['success' => false, 'message' => 'Erro: Nenhuma selfie enviada!'], 422);
        }
        
        $user->update(['selfie_status' => 'APPROVED']);
        
        \Log::info("Operador " . auth()->id() . " aprovou a selfie do usuário {$user->id}.");
        
        // Notificação de sucesso para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.selfie.approved',
            'Vídeo de Identidade Aprovado! ✅',
            'Seu vídeo/selfie de conformidade foi aprovado. Você acumulou +25 pontos no KYC.',
            'Segurança',
            'high'
        );

        // Verifica se o usuário é elegível para a auditoria de saques
        self::checkWithdrawalInitiation($user);
        
        return response()->json([
            'success' => true,
            'message' => 'Selfie de identificação aprovada com sucesso!'
        ]);
    }
    
    /**
     * Rejeita a selfie enviada.
     */
    public function rejectSelfie(User $user)
    {
        if ($user->selfie_path) {
            $this->documentService->deleteFile($user->selfie_path);
        }
        
        $user->update([
            'selfie_status' => 'REJECTED',
            'selfie_path' => null
        ]);
        
        \Log::warning("Operador " . auth()->id() . " rejeitou a selfie do usuário {$user->id}.");
        
        // Notificação de rejeição para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.selfie.rejected',
            'Vídeo de Identidade Rejeitado ❌',
            'Seu vídeo/selfie de conformidade foi rejeitado. Por favor, faça a gravação e reenvio na aba KYC.',
            'Segurança',
            'high'
        );
        
        return response()->json([
            'success' => true,
            'message' => 'Selfie rejeitada. O registro foi limpo para reenvio do usuário.'
        ]);
    }
    
    /**
     * Aprova manualmente a liberação do primeiro saque.
     */
    public function approveWithdrawal(User $user)
    {
        if ($user->kyc_score < 70) {
            return response()->json([
                'success' => false,
                'message' => 'Erro: Score de KYC insuficiente (mínimo de 70 pontos necessário para auditar saques)!'
            ], 422);
        }
        
        $user->update([
            'withdrawal_approved' => true,
            'withdrawal_approved_by' => auth()->id(),
            'withdrawal_approved_at' => now()
        ]);
        
        \Log::info("Operador " . auth()->id() . " aprovou manualmente a liberação de saques do usuário {$user->id}.");
        
        // Notificação de aprovação de saques para o usuário
        \App\Services\NotificationService::notify(
            $user,
            'kyc.withdrawal.approved',
            'Liberação de Saques Aprovada! ✅',
            'Seus saques e transferências na plataforma foram homologados e liberados pelo setor financeiro.',
            'Segurança',
            'high'
        );
        
        return response()->json([
            'success' => true,
            'message' => 'Primeiro saque e liberação financeira autorizados com sucesso!'
        ]);
    }

    /**
     * Verifica e dispara o início da auditoria de saques se o score for maior ou igual a 70.
     */
    public static function checkWithdrawalInitiation(User $user)
    {
        $user->refresh();
        if ($user->kyc_score >= 70 && !$user->withdrawal_approved) {
            $alreadyNotified = \App\Models\PlatformNotification::where('receiver_id', $user->id)
                ->where('type', 'kyc.withdrawal.initiated')
                ->exists();

            if (!$alreadyNotified) {
                // Notificação para o usuário
                \App\Services\NotificationService::notify(
                    $user,
                    'kyc.withdrawal.initiated',
                    'Auditoria de Saques Iniciada 💰',
                    'Você atingiu a pontuação de conformidade necessária. Nosso financeiro iniciou a auditoria de saques da sua conta.',
                    'Segurança',
                    'medium'
                );

                // Notificação para administradores
                \App\Services\NotificationService::notifyAdmins(
                    'kyc.withdrawal.initiated_admin',
                    'Fase KYC Iniciada: Liberação de Saques 💰',
                    "O usuário {$user->name} atingiu a pontuação mínima no KYC e sua conta está pronta para auditoria de saques."
                );
            }
        }
    }
    
    /**
     * Exibe imagens do documento de forma segura e autenticada (LGPD/Compliance).
     */
    public function viewDocument(Request $request, User $user, string $side)
    {
        $admin = auth()->user();
        if (!$admin || (!$admin->hasRole('super-admin') && !$admin->hasRole('admin') && !$admin->hasRole('operacional') && !$admin->hasPermission('kyc.view'))) {
            abort(403, 'Acesso não autorizado aos documentos de auditoria.');
        }

        if (!in_array($side, ['front', 'back'])) {
            abort(400, 'Lado do documento inválido.');
        }

        $path = ($side === 'front') ? $user->document_front_path : $user->document_back_path;
        
        if (!$path || !Storage::disk('local')->exists($path)) {
            abort(404, 'Arquivo de documento não encontrado.');
        }

        Log::info("Auditor {$admin->id} visualizou documento KYC ({$side}) do usuário {$user->id}.", [
            'admin_id' => $admin->id,
            'target_user_id' => $user->id,
            'side' => $side,
            'ip' => $request->ip(),
        ]);

        return $this->documentService->streamResponse($path, $request);
    }
    
    /**
     * Exibe a selfie de forma segura e autenticada.
     */
    public function viewSelfie(Request $request, User $user)
    {
        $admin = auth()->user();
        if (!$admin || (!$admin->hasRole('super-admin') && !$admin->hasRole('admin') && !$admin->hasRole('operacional') && !$admin->hasPermission('kyc.view'))) {
            abort(403, 'Acesso não autorizado aos documentos de auditoria.');
        }

        $path = $user->selfie_path;
        
        if (!$path || !Storage::disk('local')->exists($path)) {
            abort(404, 'Selfie não encontrada.');
        }

        Log::info("Auditor {$admin->id} visualizou selfie KYC do usuário {$user->id}.", [
            'admin_id' => $admin->id,
            'target_user_id' => $user->id,
            'ip' => $request->ip(),
        ]);

        return $this->documentService->streamResponse($path, $request);
    }
    
    /**
     * Algoritmo de validação matemática do CPF brasileiro.
     */
    private function validateCpfMath(string $cpf): bool
    {
        if (strlen($cpf) != 11) {
            return false;
        }
        if (preg_match('/(\d)\1{10}/', $cpf)) {
            return false; // Ignora sequências de dígitos idênticos
        }
        
        // Verifica dígitos verificadores
        for ($t = 9; $t < 11; $t++) {
            for ($d = 0, $c = 0; $c < $t; $c++) {
                $d += $cpf[$c] * (($t + 1) - $c);
            }
            $d = ((10 * $d) % 11) % 10;
            if ($cpf[$c] != $d) {
                return false;
            }
        }
        return true;
    }
}
