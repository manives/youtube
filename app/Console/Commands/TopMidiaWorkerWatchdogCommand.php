<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\TopmidiaVideoJob;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class TopMidiaWorkerWatchdogCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'topmidia:worker-watchdog 
                            {--recover : Apenas recupera jobs travados em processing}
                            {--force : Força o reinício do worker}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Monitora a saúde e atividade do Remotion Local Worker no S.O. e auto-recupera jobs travados';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Iniciando checagem do Watchdog do TopMídia Worker...');

        // 1. Recuperar jobs estagnados em 'processing' por mais de 5 minutos
        $staleCount = $this->recoverStaleJobs();
        if ($staleCount > 0) {
            $this->warn("{$staleCount} job(s) travado(s) em processing foram recuperados e retornados para a fila (pending).");
        }

        if ($this->option('recover')) {
            $this->info('Modo --recover finalizado.');
            return self::SUCCESS;
        }

        // 2. Chamar o script de watchdog nativo do S.O.
        $watchdogScript = base_path('remotion-worker/watchdog.sh');
        if (file_exists($watchdogScript)) {
            $serverUrl = rtrim(config('app.url', url('/')), '/');
            $cmd = sprintf('/bin/bash %s --server %s', escapeshellarg($watchdogScript), escapeshellarg($serverUrl));
            
            $output = [];
            $exitCode = 0;
            exec($cmd, $output, $exitCode);

            $this->info("Watchdog de S.O. executado com sucesso (código: {$exitCode}).");
        } else {
            $this->error("Script remotion-worker/watchdog.sh não encontrado em: {$watchdogScript}");
        }

        return self::SUCCESS;
    }

    /**
     * Auto-recupera jobs que ficaram em processamento por tempo excessivo sem conclusão
     */
    protected function recoverStaleJobs(): int
    {
        // Jobs em 'processing' há mais de 5 minutos são considerados estagnados
        $staleJobs = TopmidiaVideoJob::where('status', 'processing')
            ->where('started_at', '<', now()->subMinutes(5))
            ->get();

        $count = 0;
        foreach ($staleJobs as $job) {
            $attempts = (int) $job->attempts;
            if ($attempts >= 4) {
                // Já tentou 4 vezes sem sucesso, marca como falha para permitir intervenção/retentativa
                $job->update([
                    'status'        => 'failed',
                    'error_message' => 'Job cancelado após 4 tentativas com timeout de renderização.',
                    'completed_at'  => now(),
                ]);
            } else {
                // Retorna para pending para que o worker reiniciado tente processar
                $job->update([
                    'status'        => 'pending',
                    'error_message' => 'Auto-recuperado pelo Watchdog após congelamento de renderização.',
                    'started_at'    => null,
                ]);
            }
            $count++;
            Log::warning("[TopMidia Watchdog] Job #{$job->id} (faixa #{$job->track_id}, {$job->format}) recuperado de processamento estagnado.");
        }

        return $count;
    }
}
