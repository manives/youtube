<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\UserSubscription;
use App\Services\NotificationService;
use App\Services\PagBankSubscriptionService;
use Illuminate\Support\Facades\Log;

class CheckSubscriptionExpirationsCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'subscriptions:check-expirations';

    /**
     * The console command description.
     */
    protected $description = 'Verifica expiração de créditos de usuários, envia alertas de 48h e renovação Pix, e aplica downgrades agendados';

    /**
     * Execute the console command.
     */
    public function handle(PagBankSubscriptionService $subscriptionService)
    {
        $this->info('Iniciando verificação de assinaturas e expiração de créditos...');

        // 1. Expirar créditos de usuários não-admin com créditos_expires_at no passado
        $expiredUsers = User::whereNotNull('credits_expires_at')
            ->where('credits_expires_at', '<=', now())
            ->where('credits', '>', 0)
            ->get();

        $expiredCount = 0;
        foreach ($expiredUsers as $u) {
            // Se o usuário for admin ou super-admin, não expira
            if ($u->hasRole('admin') || $u->hasRole('super-admin')) {
                $u->update(['credits_expires_at' => null]);
                continue;
            }

            $lostCredits = $u->credits;
            $u->update([
                'credits' => 0,
                'credits_expires_at' => null,
                'credits_updated_at' => now(),
            ]);

            Log::info("[SubscriptionsCron] {$lostCredits} créditos expirados automaticamente para o usuário #{$u->id} ({$u->name}).");
            $expiredCount++;
        }
        $this->info("Créditos expirados para {$expiredCount} usuário(s).");

        // 2. Notificação preventiva de 48 horas antes da expiração
        $warningUsers = User::whereNotNull('credits_expires_at')
            ->where('credits_expires_at', '>', now())
            ->where('credits_expires_at', '<=', now()->addHours(48))
            ->where('credits', '>', 0)
            ->get();

        $warnedCount = 0;
        foreach ($warningUsers as $u) {
            if ($u->hasRole('admin') || $u->hasRole('super-admin')) {
                continue;
            }

            try {
                NotificationService::notifyCreditsExpiring($u, $u->credits, '48 horas');
                $warnedCount++;
            } catch (\Throwable $e) {
                Log::warning("[SubscriptionsCron] Falha ao notificar expiração para usuário #{$u->id}: " . $e->getMessage());
            }
        }
        $this->info("Alerta de 48h enviado para {$warnedCount} usuário(s).");

        // 3. Alerta de renovação Pix para planos que vencem em até 3 dias
        $pixEndingSubscriptions = UserSubscription::where('payment_method', 'pix')
            ->where('status', 'active')
            ->whereNotNull('current_cycle_ends_at')
            ->where('current_cycle_ends_at', '>', now())
            ->where('current_cycle_ends_at', '<=', now()->addDays(3))
            ->get();

        foreach ($pixEndingSubscriptions as $sub) {
            $user = $sub->user;
            if (!$user) continue;

            $days = max(1, now()->diffInDays($sub->current_cycle_ends_at));
            \App\Models\PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'subscription_renewal_reminder',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => "⏰ Seu Plano Vence em {$days} dia(s)",
                'message' => "Seu ciclo do plano {$sub->plan?->name} encerra em {$days} dia(s). Renove agora via Pix na área Minha Assinatura para manter seus créditos e benefícios ativos!",
                'short_message' => "Renove seu plano em {$days} dia(s)",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'action_url' => '/escritorio-virtual/minha-assinatura',
                'action_data' => [
                    'subscription_id' => $sub->id,
                    'buttons' => [
                        ['label' => 'Renovar Agora', 'url' => '/escritorio-virtual/minha-assinatura', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 4. Aplicar Downgrades Agendados cujo ciclo terminou
        $downgradesDue = UserSubscription::where('status', 'scheduled_downgrade')
            ->whereNotNull('next_plan_id')
            ->whereNotNull('current_cycle_ends_at')
            ->where('current_cycle_ends_at', '<=', now())
            ->get();

        $downgradeCount = 0;
        foreach ($downgradesDue as $sub) {
            $subscriptionService->applyScheduledDowngrade($sub);
            $downgradeCount++;
        }
        $this->info("{$downgradeCount} downgrade(s) agendado(s) aplicado(s).");

        $this->info('Verificação concluída com sucesso.');
        return 0;
    }
}
