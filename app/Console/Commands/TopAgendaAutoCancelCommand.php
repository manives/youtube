<?php

namespace App\Console\Commands;

use App\Services\TopAgendaService;
use Illuminate\Console\Command;

class TopAgendaAutoCancelCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'topagendas:processar-prazos';

    /**
     * The console command description.
     */
    protected $description = 'Varre TopAgendas no prazo limite de antecedência configurado e executa cancelamento automático de não confirmados com retenção parcial de 50% para saldo de rodas.';

    /**
     * Execute the console command.
     */
    public function handle(TopAgendaService $agendaService): int
    {
        $resultado = $agendaService->processarCancelamentosPorPrazo();
        $this->info(sprintf(
            'TopAgendas verificadas: %d | Participações canceladas automaticamente: %d',
            $resultado['agendas_verificadas'] ?? 0,
            $resultado['participantes_cancelados'] ?? 0
        ));

        return self::SUCCESS;
    }
}
