<?php

namespace App\Console\Commands;

use App\Services\TopAgendaService;
use Illuminate\Console\Command;

class TopAgendaReconfirmarCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'topagendas:reconfirmar';

    /**
     * The console command description.
     */
    protected $description = 'Dispara notificações de reconfirmação regressiva (metades sucessivas do tempo restante) para TopAgendas futuras.';

    /**
     * Execute the console command.
     */
    public function handle(TopAgendaService $agendaService): int
    {
        $processadas = $agendaService->processarReconfirmacoesRegressivas();
        $this->info("Reconfirmações regressivas processadas: {$processadas} agenda(s).");

        return self::SUCCESS;
    }
}
