<?php

namespace App\Console\Commands;

use App\Models\PublisherStatement;
use App\Models\Setting;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CleanupExpiredPublisherStatements extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'publishers:cleanup-expired-statements {--days= : Número de dias para expiração}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remove os arquivos físicos de PDF dos extratos de editoramento após o período de retenção configurado (mantendo os hashes e registros no banco para validação perene).';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $retentionDays = $this->option('days') ?: Setting::getValue('publisher_statement_retention_days', 30);
        $retentionDays = max(1, (int) $retentionDays);

        $cutoffDate = now()->subDays($retentionDays);

        $this->info("Iniciando rotina de limpeza de extratos de editoramento anteriores a {$cutoffDate->format('d/m/Y H:i:s')} (Retenção: {$retentionDays} dias)...");

        $statements = PublisherStatement::whereNotNull('pdf_path')
            ->whereNull('pdf_purged_at')
            ->where('created_at', '<', $cutoffDate)
            ->get();

        $purgedCount = 0;
        $missingCount = 0;

        foreach ($statements as $statement) {
            $path = $statement->pdf_path;

            $deleted = false;
            if ($path && Storage::disk('local')->exists($path)) {
                Storage::disk('local')->delete($path);
                $deleted = true;
            }
            if ($path && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
                $deleted = true;
            }

            if ($deleted) {
                $purgedCount++;
            } else {
                $missingCount++;
            }

            // Marca o extrato como purgado fisicamente, mantendo todos os metadados e hashes intactos
            $statement->update([
                'pdf_purged_at' => now(),
            ]);
        }

        $summary = "Limpeza de extratos concluída: {$purgedCount} arquivo(s) PDF removido(s) do storage. {$missingCount} já não existiam. Metadados e registros na tabela documents foram preservados para validação oficial.";
        $this->info($summary);
        Log::info($summary);

        return 0;
    }
}
