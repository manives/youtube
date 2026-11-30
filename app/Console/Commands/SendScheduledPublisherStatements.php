<?php

namespace App\Console\Commands;

use App\Models\Publisher;
use App\Services\PublisherStatementService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class SendScheduledPublisherStatements extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'publishers:send-statements {--force : Executa o envio mesmo fora da data agendada} {--publisher= : ID específico de uma editora}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera e envia os extratos periódicos de obras e licenças para as editoras cadastradas.';

    /**
     * Execute the console command.
     */
    public function handle(PublisherStatementService $statementService): int
    {
        $this->info('Iniciando processamento de extratos periódicos para editoras...');

        $query = Publisher::where('is_active', true)->with('user');

        $specificId = $this->option('publisher');
        if ($specificId) {
            $query->where('id', $specificId);
        } elseif (!$this->option('force')) {
            // Busca apenas editoras onde a data de próximo envio já chegou ou nunca foi enviado
            $query->where(function ($q) {
                $q->whereNull('next_statement_at')
                  ->orWhere('next_statement_at', '<=', now());
            });
        }

        $publishers = $query->get();

        if ($publishers->isEmpty()) {
            $this->info('Nenhuma editora agendada para envio de extrato neste momento.');
            return 0;
        }

        $this->info("Total de editoras a processar: {$publishers->count()}");

        $sentCount = 0;
        $failedCount = 0;

        foreach ($publishers as $publisher) {
            $this->line("Processando Editora: {$publisher->name} (ID #{$publisher->id}, Compositor: {$publisher->user->name})...");

            try {
                $statement = $statementService->generateAndSendStatement($publisher);
                if ($statement->status === 'sent') {
                    $this->info("  -> [SUCESSO] Extrato enviado para: {$publisher->email}");
                    $sentCount++;
                } else {
                    $this->warn("  -> [FALHA] Registro gerado com status 'failed'");
                    $failedCount++;
                }
            } catch (\Throwable $e) {
                $this->error("  -> [ERRO] " . $e->getMessage());
                Log::error("Erro no comando publishers:send-statements para editora #{$publisher->id}: " . $e->getMessage());
                $failedCount++;
            }
        }

        $this->info("Concluído: {$sentCount} extratos enviados com sucesso, {$failedCount} falhas.");
        return 0;
    }
}
