<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AptidaoOperacionalService;
use App\Services\AptidaoReminderService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class ApoController extends Controller
{
    protected AptidaoOperacionalService $aptidaoService;

    public function __construct(AptidaoOperacionalService $aptidaoService)
    {
        $this->aptidaoService = $aptidaoService;
    }

    /**
     * Exibe o painel de auditoria da Validação APO (Aptidão Operacional).
     */
    public function index(Request $request)
    {
        $query = User::query();

        // Busca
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

        // Filtro de Status APO
        if ($request->filled('status')) {
            $status = $request->status;
            if ($status === 'COMPLETED') {
                $query->where('dados_completos', 1)
                      ->where('withdrawal_approved', 1)
                      ->where('cpf_verified', 1);
            } elseif ($status === 'IN_PROGRESS') {
                $query->where(function($q) {
                    $q->where('dados_completos', 1)
                      ->orWhere('cpf_verified', 1)
                      ->orWhere('email_verified', 1)
                      ->orWhereNotNull('email_verified_at');
                })->where(function($q) {
                    $q->where('withdrawal_approved', 0)
                      ->orWhereNull('withdrawal_approved');
                });
            } elseif ($status === 'PENDING') {
                $query->where('dados_completos', 0)
                      ->where('cpf_verified', 0)
                      ->where('email_verified', 0)
                      ->whereNull('email_verified_at');
            }
        }

        $users = $query->with('activeRoles')->orderBy('id', 'desc')->paginate(15)->withQueryString();

        // Transforma a coleção injetando os dados de Aptidão Operacional
        $users->getCollection()->transform(function ($u) {
            try {
                $apoData = $this->aptidaoService->getAptidaoData($u);
                $u->apo_percentage = $apoData['overall_percentage'] ?? 0;
                $u->apo_status = $apoData['status']['key'] ?? 'pending';
                $u->apo_status_label = $apoData['status']['label'] ?? 'Pendente';
                $u->apo_fases = $apoData['fases'] ?? [];
                $u->apo_fases_completed = collect($apoData['fases'] ?? [])->where('is_completed', true)->count();
                $u->apo_fases_total = count($apoData['fases'] ?? []);
                $u->apo_role = $apoData['active_role'] ?? 'compositor';
                $u->apo_role_title = $apoData['role_title'] ?? 'Compositor';
            } catch (\Throwable $e) {
                $u->apo_percentage = 0;
                $u->apo_status = 'pending';
                $u->apo_status_label = 'Pendente';
                $u->apo_fases = [];
                $u->apo_fases_completed = 0;
                $u->apo_fases_total = 9;
                $u->apo_role = 'compositor';
                $u->apo_role_title = 'Compositor';
            }
            return $u;
        });

        return Inertia::render('Admin/Apo/Index', [
            'users' => $users,
            'filters' => $request->all(['search', 'status'])
        ]);
    }

    /**
     * Retorna os detalhes de Aptidão Operacional de um usuário específico.
     */
    public function show(User $user)
    {
        try {
            $user->loadMissing('activeRoles');
            $apoData = $this->aptidaoService->getAptidaoData($user);
        } catch (\Throwable $e) {
            $apoData = null;
        }

        return response()->json([
            'success' => true,
            'user' => $user,
            'aptidao' => $apoData
        ]);
    }

    /**
     * Dispara manualmente o lembrete multicanal da Esteira de Aptidão Operacional para um usuário.
     * (Mesma rotina agendada no Cron Job).
     */
    public function sendReminder(Request $request, User $user, AptidaoReminderService $reminderService)
    {
        try {
            if (!$user->email) {
                return response()->json([
                    'success' => false,
                    'message' => 'O usuário não possui um endereço de e-mail cadastrado.',
                ], 422);
            }

            $targetRole = $request->input('role');
            $result = $reminderService->sendReminder($user, force: true, targetRole: $targetRole);

            if (!$result['success']) {
                return response()->json([
                    'success' => false,
                    'message' => $result['reason'] ?? 'Não foi possível disparar o lembrete para este usuário.',
                ], 422);
            }

            $channels = [];
            if (!empty($result['channels']['email'])) $channels[] = 'E-mail';
            if (!empty($result['channels']['bell'])) $channels[] = 'Sino';
            if (!empty($result['channels']['push'])) $channels[] = 'Push';
            $channelsStr = implode(', ', $channels) ?: 'Canais cadastrados';
            $roleTitle = $result['role_title'] ?? 'Compositor TOP';

            return response()->json([
                'success' => true,
                'message' => "E-mail e lembrete da esteira ({$channelsStr}) disparados com sucesso para {$user->name} ({$roleTitle})!",
                'details' => [
                    'user_id' => $user->id,
                    'user_name' => $user->name,
                    'user_email' => $user->email,
                    'overall_percentage' => $result['overall_percentage'] ?? 0,
                    'remaining_percentage' => $result['remaining_percentage'] ?? 0,
                    'template' => $result['template'] ?? null,
                    'channels' => $result['channels'] ?? [],
                ]
            ]);
        } catch (\Throwable $e) {
            Log::error("Erro ao disparar lembrete manual da esteira APO para user #{$user->id}: " . $e->getMessage(), [
                'exception' => $e
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno ao processar disparo do lembrete: ' . $e->getMessage(),
            ], 500);
        }
    }
}
