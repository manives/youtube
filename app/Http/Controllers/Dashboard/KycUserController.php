<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class KycUserController extends Controller
{
    /**
     * Exibe o painel de Verificação KYC do compositor / promoter.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $isAllowed = in_array($activeRole, ['compositor', 'empresario', 'manager', 'promoter', 'admin', 'super-admin']);

        if (!$isAllowed) {
            return redirect()->route('escritorio-virtual');
        }

        // Helper para formatar datas com segurança (lidando com strings, instâncias Carbon ou null)
        $formatDate = function($date) {
            if (!$date) return now()->format('d/m/Y H:i');
            if ($date instanceof \Carbon\Carbon) {
                return $date->format('d/m/Y H:i');
            }
            try {
                return \Carbon\Carbon::parse($date)->format('d/m/Y H:i');
            } catch (\Exception) {
                return now()->format('d/m/Y H:i');
            }
        };

        // Estatísticas padrões do dashboard
        $stats = [
            'saldoCreditos' => $user->credits ?? 0,
            'obras_registradas' => \App\Models\MusicTrack::where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      });
            })->count(),
            'total_videos' => \App\Models\VideoGeneration::where('user_id', $user->id)->count(),
            'total_contratos' => $user->contracts_count,
        ];

        // Histórico de KYC dinâmico (verificações realizadas)
        $historico = [];
        
        if ($user->email_verified || $user->email_verified_at) {
            $historico[] = [
                'step' => 'E-mail verificado',
                'details' => $user->email,
                'date' => $formatDate($user->email_verified_at),
                'success' => true
            ];
        }

        if ($user->cpf_verified) {
            $historico[] = [
                'step' => 'CPF validado',
                'details' => $user->cpf ? substr($user->cpf, 0, 3) . '.***.***-**' : 'Verificado',
                'date' => now()->format('d/m/Y H:i'),
                'success' => true
            ];
        }

        if ($user->phone_verified || $user->phone_verified_at) {
            $historico[] = [
                'step' => 'Telefone validado',
                'details' => $user->phone,
                'date' => $formatDate($user->phone_verified_at),
                'success' => true
            ];
        }

        if ($user->document_status === 'APPROVED') {
            $historico[] = [
                'step' => 'Documento aprovado',
                'details' => $user->document_type ? $user->document_type : 'RG/CNH',
                'date' => now()->format('d/m/Y H:i'),
                'success' => true
            ];
        }

        if ($user->selfie_status === 'APPROVED') {
            $historico[] = [
                'step' => 'Selfie aprovada',
                'details' => 'Reconhecimento facial',
                'date' => now()->format('d/m/Y H:i'),
                'success' => true
            ];
        }

        if ($user->withdrawal_approved) {
            $historico[] = [
                'step' => 'Saques liberados',
                'details' => 'Homologação administrativa',
                'date' => $formatDate($user->withdrawal_approved_at),
                'success' => true
            ];
        }

        $withdrawalLimitRaw = floatval(\App\Models\Setting::getValue('kyc_withdrawal_limit', 5000.00, 'financial'));
        $withdrawalLimit = 'R$ ' . number_format($withdrawalLimitRaw, 2, ',', '.') . ' / dia';
        $auditTime = (int) \App\Models\Setting::getValue('kyc_audit_time', 24, 'financial');

        return Inertia::render('DashboardV2/Kyc/Index', [
            'user' => $user,
            'stats' => $stats,
            'historico' => $historico,
            'viewMode' => 'kyc',
            'kyc_withdrawal_limit' => $withdrawalLimit,
            'kyc_audit_time' => $auditTime,
        ]);
    }
}
