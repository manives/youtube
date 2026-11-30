<?php

namespace App\Console\Commands;

use App\Services\BirthdayGreetingService;
use Carbon\Carbon;
use Illuminate\Console\Command;

class SendBirthdayGreetingsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'users:send-birthday-greetings
                            {--dry-run : Simula o envio sem disparar notificações e sem gravar logs}
                            {--user= : ID de um usuário específico para envio ou teste}
                            {--date= : Data de referência no formato Y-m-d (padrão: hoje)}
                            {--force : Envia mesmo que o usuário já tenha recebido mensagem neste ano}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Dispara felicitações de aniversário multicanal (Sino, E-mail, Web Push) para aniversariantes do dia ressaltando a parceria com a compositor.top.';

    /**
     * Execute the console command.
     */
    public function handle(BirthdayGreetingService $service): int
    {
        $isDryRun = (bool) $this->option('dry-run');
        $force = (bool) $this->option('force');
        $specificUserId = $this->option('user') ? (int) $this->option('user') : null;
        $dateOption = $this->option('date');

        $referenceDate = now();
        if ($dateOption) {
            try {
                $referenceDate = Carbon::createFromFormat('Y-m-d', $dateOption);
            } catch (\Throwable $e) {
                $this->error("Formato de data inválido '{$dateOption}'. Utilize o formato Y-m-d (ex: 2026-11-12).");
                return Command::FAILURE;
            }
        }

        $this->info('================================================================');
        $this->info('🎂 compositor.top - Disparo de Felicitações de Aniversário');
        $this->info('================================================================');
        $this->comment("Data de referência: {$referenceDate->format('d/m/Y')}");

        if ($isDryRun) {
            $this->warn('MODO DRY-RUN ATIVADO: Nenhuma notificação real será disparada.');
        }
        if ($force) {
            $this->warn('MODO FORCE ATIVADO: Trava de envio único anual será ignorada.');
        }
        if ($specificUserId) {
            $this->comment("Filtro por usuário específico ativado: #{$specificUserId}");
        }

        $result = $service->processDailyBirthdayGreetings(
            referenceDate: $referenceDate,
            force: $force,
            dryRun: $isDryRun,
            specificUserId: $specificUserId
        );

        $this->info("Total de usuários analisados: {$result['total_analyzed']}");
        $this->info("Mensagens enviadas com sucesso: {$result['total_sent']}");
        $this->info("Usuários não elegíveis / ignorados: {$result['total_skipped']}");

        if (!empty($result['processed'])) {
            $this->table(
                ['ID', 'Nome', 'E-mail', 'Canais'],
                array_map(function ($item) {
                    $channels = [];
                    if (!empty($item['channels_sent']['bell'])) $channels[] = 'Sino';
                    if (!empty($item['channels_sent']['email'])) $channels[] = 'E-mail';
                    if (!empty($item['channels_sent']['push'])) $channels[] = 'Web Push';

                    return [
                        $item['user_id'],
                        $item['name'],
                        $item['email'] ?: 'N/A',
                        implode(', ', $channels) ?: 'Nenhum',
                    ];
                }, $result['processed'])
            );
        }

        $this->info('✨ Processamento de aniversários finalizado com sucesso!');
        return Command::SUCCESS;
    }
}
