<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\AptidaoOperacionalService;
use App\Services\AptidaoReminderService;
use Illuminate\Console\Command;

class SendAptidaoReminderCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'aptidao:send-reminders 
                            {--dry-run : Simula o envio sem disparar notificações e sem gravar logs}
                            {--user= : ID de um usuário específico para envio ou teste}
                            {--role= : Filtra por perfil específico (compositor, promoter, cantor, produtor-musical)}
                            {--never-notified : Dispara apenas para usuários que NUNCA receberam nenhuma notificação da esteira}
                            {--force : Ignora a janela de carência de 3 dias para o envio}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Dispara notificações multicanal (Sino, E-mail, Push) da Esteira de Aptidão Operacional para Compositores, Promoters, Cantores e Produtores Musicais com envio único por usuário, cadência de 3 dias e modelos anti-fadiga.';

    /**
     * Execute the console command.
     */
    public function handle(
        AptidaoReminderService $reminderService,
        AptidaoOperacionalService $aptidaoService
    ): int {
        $isDryRun = (bool) $this->option('dry-run');
        $force = (bool) $this->option('force');
        $specificUserId = $this->option('user');
        $roleFilter = $this->option('role');
        $onlyNeverNotified = (bool) $this->option('never-notified');

        $this->info('================================================================');
        $this->info('🚀 Esteira de Aptidão Operacional - Lembretes Multicanal');
        $this->info('================================================================');
        if ($isDryRun) {
            $this->warn('MODO DRY-RUN ATIVADO: Nenhuma notificação real será disparada.');
        }
        if ($force) {
            $this->warn('MODO FORCE ATIVADO: A carência de 3 dias será ignorada.');
        }
        if ($onlyNeverNotified) {
            $this->comment('MODO NEVER-NOTIFIED ATIVADO: Apenas usuários que NUNCA foram notificados.');
        }
        if ($roleFilter) {
            if (!in_array($roleFilter, AptidaoReminderService::TARGET_ROLES, true)) {
                $allowed = implode(', ', AptidaoReminderService::TARGET_ROLES);
                $this->error("Papel '{$roleFilter}' inválido. Papéis permitidos: {$allowed}");
                return 1;
            }
            $this->comment("Filtro de perfil ativado: {$roleFilter}");
        }

        // 1. Busca os usuários alvo garantindo distinção (1 usuário único por iteração)
        if ($specificUserId) {
            $user = User::find($specificUserId);
            if (!$user) {
                $this->error("Usuário #{$specificUserId} não encontrado.");
                return 1;
            }
            $users = collect([$user]);
        } else {
            $targetRoles = $roleFilter ? [$roleFilter] : AptidaoReminderService::TARGET_ROLES;
            $users = User::activeTargetRoles($targetRoles)->distinct()->get();
        }

        $this->info("Total de usuários ativos analisados: {$users->count()}");

        $eligibleCount = 0;
        $processedCount = 0;
        $skippedCount = 0;
        $byRoleCount = [];

        $rows = [];

        foreach ($users as $user) {
            // Resolve o papel prioritário único para este usuário
            $roleSlug = $reminderService->resolveTargetRole($user, $roleFilter);
            if (!$roleSlug) {
                $skippedCount++;
                continue;
            }

            $aptidaoData = $aptidaoService->getAptidaoData($user, $roleSlug);
            $isEligible = $reminderService->isEligible($user, $aptidaoData, $force, $reason, $roleSlug);

            if (!$isEligible) {
                $skippedCount++;
                continue;
            }

            // Se for exigido apenas quem NUNCA foi notificado, verifica se já existe qualquer log anterior
            if ($onlyNeverNotified && \App\Models\AptidaoReminderLog::where('user_id', $user->id)->exists()) {
                $skippedCount++;
                continue;
            }

            $overallPercentage = (int) ($aptidaoData['overall_percentage'] ?? 0);
            $remainingPercentage = max(0, 100 - $overallPercentage);
            $nextTemplate = $reminderService->getNextTemplateForUser($user, $roleSlug);
            $roleConfig = AptidaoReminderService::ROLE_CONFIGS[$roleSlug] ?? AptidaoReminderService::ROLE_CONFIGS['compositor'];

            $eligibleCount++;
            $byRoleCount[$roleSlug] = ($byRoleCount[$roleSlug] ?? 0) + 1;

            // Canais potenciais
            $hasEmail = !empty($user->email);
            $hasPush = method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists();

            $channelsPreview = [
                'Sino' => 'Sim',
                'E-mail' => $hasEmail ? 'Sim' : 'Não',
                'Push' => $hasPush ? 'Sim' : 'Não',
            ];

            $rows[] = [
                $user->id,
                $user->display_name ?: $user->name,
                $user->email ?: 'N/A',
                $roleConfig['label'],
                "{$overallPercentage}% (Falta {$remainingPercentage}%)",
                "#{$nextTemplate['id']} - {$nextTemplate['theme']}",
                collect($channelsPreview)->filter(fn($v) => $v === 'Sim')->keys()->implode(', '),
            ];

            if (!$isDryRun) {
                $result = $reminderService->sendReminder($user, $force, $roleSlug);
                if ($result['success']) {
                    $processedCount++;
                }
            }
        }

        $this->table(
            ['ID', 'Usuário', 'E-mail', 'Perfil', 'Progresso', 'Modelo (Anti-Fadiga)', 'Canais'],
            $rows
        );

        $this->newLine();
        $this->info("Resumo da Operação:");
        $this->line("- Total de usuários elegíveis: {$eligibleCount}");
        foreach (AptidaoReminderService::TARGET_ROLES as $role) {
            $label = AptidaoReminderService::ROLE_CONFIGS[$role]['label'] ?? $role;
            $count = $byRoleCount[$role] ?? 0;
            $this->line("  • {$label}: {$count}");
        }
        $this->line("- Desconsiderados (100% concluídos ou notificados há menos de 3 dias): {$skippedCount}");

        if (!$isDryRun) {
            $this->info("✅ Notificações enviadas com sucesso para {$processedCount} usuários.");
        } else {
            $this->comment("Simulação concluída com sucesso. Nenhuma ação gravada em banco.");
        }

        return 0;
    }
}
