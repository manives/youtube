<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class CheckWebhookLogsCommand extends Command
{
    protected $signature = 'payment:logs {order_id} {--lines=50 : Número de linhas para exibir}';
    protected $description = 'Verifica logs relacionados a um order_id';

    public function handle()
    {
        $orderId = $this->argument('order_id');
        $lines = $this->option('lines');
        
        $logFile = storage_path('logs/laravel.log');
        
        if (!File::exists($logFile)) {
            $this->error("Arquivo de log não encontrado: {$logFile}");
            return 1;
        }
        
        $this->info("Buscando logs para: {$orderId}");
        $this->info("Últimas {$lines} ocorrências:");
        $this->newLine();
        
        $content = File::get($logFile);
        $allLines = explode("\n", $content);
        
        $relevantLines = [];
        foreach ($allLines as $line) {
            if (stripos($line, $orderId) !== false) {
                $relevantLines[] = $line;
            }
        }
        
        if (empty($relevantLines)) {
            $this->warn("Nenhum log encontrado para este order_id");
            return 0;
        }
        
        $lastLines = array_slice($relevantLines, -$lines);
        
        foreach ($lastLines as $line) {
            // Destacar webhooks
            if (stripos($line, 'webhook') !== false) {
                $this->line("<fg=cyan>{$line}</>");
            } elseif (stripos($line, 'error') !== false || stripos($line, 'ERROR') !== false) {
                $this->line("<fg=red>{$line}</>");
            } elseif (stripos($line, 'PAID') !== false) {
                $this->line("<fg=green>{$line}</>");
            } else {
                $this->line($line);
            }
        }
        
        $this->newLine();
        $this->info("Total de ocorrências encontradas: " . count($relevantLines));
        
        return 0;
    }
}

