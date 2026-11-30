<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\WalletValidation;
use App\Notifications\WebPushNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Carbon\Carbon;

class WalletValidationController extends Controller
{
    /**
     * Página pública de validação de autenticidade acessada via QR Code ou link direto.
     * Ex: /carteira/validar/CMP-32444
     */

    public function validateCode(Request $request, string $code)
    {
        $codeClean = strtoupper(trim($code));

        // 1. Busca por código direto ou por extração do ID numérico
        $user = User::where('composer_code', $codeClean)->first();

        if (!$user) {
            $numericId = (int) preg_replace('/\D/', '', $codeClean);
            if ($numericId > 0) {
                $user = User::find($numericId);
            }
        }

        if (!$user || $user->is_blocked) {
            return Inertia::render('Public/WalletValidation/Show', [
                'isValid' => false,
                'composerCode' => $codeClean,
                'errorMessage' => 'Identificador não localizado ou registro inativo na base oficial da compositor.top.',
            ]);
        }

        // 2. Registra o evento de validação para auditoria e histórico do compositor
        $ipHash = hash('sha256', $request->ip() ?? '127.0.0.1');
        $userAgent = substr($request->userAgent() ?? 'Desconhecido', 0, 500);

        try {
            WalletValidation::create([
                'composer_id' => $user->id,
                'composer_code' => $user->composer_code,
                'ip_hash' => $ipHash,
                'user_agent' => $userAgent,
                'validated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            Log::error("Erro ao registrar log de validação da carteira: " . $e->getMessage());
        }

        // 3. Dispara notificação Web Push & Notificação Interna para o Compositor
        try {
            $notification = new WebPushNotification(
                title: '🔐 Sua identidade foi validada',
                body: "Seu ID {$user->composer_code} foi consultado na compositor.top.",
                url: '/escritorio-virtual/carteira',
                type: 'wallet_verified',
                data: [
                    'composer_code' => $user->composer_code,
                    'ip_hash' => substr($ipHash, 0, 12),
                    'validated_at' => now()->toISOString(),
                ]
            );

            // Sincroniza notificação interna no sino
            $notification->syncPlatformNotification($user);

            // Dispara Push nativo do navegador
            $user->notify($notification);
        } catch (\Throwable $e) {
            Log::warning("Aviso ao disparar push de validação para compositor #{$user->id}: " . $e->getMessage());
        }

        // 4. Renderiza o Certificado Público de Autenticidade
        $validationHash = strtoupper(substr(hash('sha256', $user->composer_code . '|' . $user->id . '|' . now()->timestamp), 0, 16));

        return Inertia::render('Public/WalletValidation/Show', [
            'isValid' => true,
            'composer' => [
                'id' => $user->id,
                'composer_code' => $user->composer_code,
                'name' => $user->display_name ?: $user->name,
                'nome_artistico' => $user->nome_artistico,
                'photo_url' => $user->photo_url,
                'member_since' => $user->created_at ? $user->created_at->format('d/m/Y') : 'Recente',
                'is_verified' => ($user->kyc_score >= 90 || $user->is_authorized),
                'kyc_classification' => $user->kyc_classification,
            ],
            'validationDetails' => [
                'validation_hash' => $validationHash,
                'validated_at' => now()->format('d/m/Y \à\s H:i:s'),
                'server_time' => now()->toIso8601String(),
            ]
        ]);
    }

    /**
     * Exibe a Carteira Virtual do Compositor no Painel do Usuário (/escritorio-virtual/carteira).
     */
    public function showCarteira(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $activeRole = session('active_role') ?? $request->cookie('active_role') ?? ($user->activeRoles()->first()?->slug);
        $isAllowed = in_array($activeRole, ['compositor', 'admin', 'super-admin']) || $user->hasRole('compositor') || $user->hasRole('admin') || $user->hasRole('super-admin');

        if (!$isAllowed) {
            abort(403, 'A Carteira Digital está disponível apenas para compositores e administradores.');
        }

        $validations = WalletValidation::where('composer_id', $user->id)
            ->orderBy('validated_at', 'desc')
            ->limit(30)
            ->get()
            ->map(function ($v) {
                return [
                    'id' => $v->id,
                    'composer_code' => $v->composer_code,
                    'validated_at' => $v->validated_at->format('d/m/Y H:i'),
                    'relative_time' => $this->formatRelativeDate($v->validated_at),
                ];
            });

        $validationUrl = url("/carteira/validar/{$user->composer_code}");


        return Inertia::render('DashboardV2/Carteira/Index', [
            'composer' => [
                'id' => $user->id,
                'composer_code' => $user->composer_code,
                'name' => $user->display_name ?: $user->name,
                'nome_completo' => $user->nome_completo ?: $user->name,
                'nome_artistico' => $user->nome_artistico,
                'cidade' => $user->cidade,
                'estado' => $user->estado,
                'photo_url' => $user->photo_url,
                'member_since' => $user->created_at ? $user->created_at->format('d/m/Y') : 'Recente',
                'is_verified' => ($user->kyc_score >= 90 || $user->is_authorized),
                'kyc_score' => $user->kyc_score ?? 0,
            ],
            'validationUrl' => $validationUrl,
            'validations' => $validations,
            'totalValidations' => WalletValidation::where('composer_id', $user->id)->count(),
        ]);
    }

    /**
     * Endpoint API para consultar o histórico de validações da carteira.
     */
    public function history(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        $activeRole = session('active_role') ?? $request->cookie('active_role') ?? ($user->activeRoles()->first()?->slug);
        $isAllowed = in_array($activeRole, ['compositor', 'admin', 'super-admin']) || $user->hasRole('compositor') || $user->hasRole('admin') || $user->hasRole('super-admin');

        if (!$isAllowed) {
            return response()->json(['success' => false, 'message' => 'Acesso restrito.'], 403);
        }


        $validations = WalletValidation::where('composer_id', $user->id)
            ->orderBy('validated_at', 'desc')
            ->limit(20)
            ->get()
            ->map(function ($v) {
                return [
                    'id' => $v->id,
                    'composer_code' => $v->composer_code,
                    'validated_at' => $v->validated_at->format('d/m/Y H:i'),
                    'relative_time' => $this->formatRelativeDate($v->validated_at),
                ];
            });

        return response()->json([
            'success' => true,
            'validations' => $validations,
            'total' => WalletValidation::where('composer_id', $user->id)->count(),
        ]);
    }

    /**
     * Formata datas amigáveis para o histórico de validações.
     */
    private function formatRelativeDate(Carbon $date): string
    {
        if ($date->isToday()) {
            return 'Hoje, ' . $date->format('H:i');
        }
        if ($date->isYesterday()) {
            return 'Ontem, ' . $date->format('H:i');
        }
        return $date->format('d/m/Y \à\s H:i');
    }
}
