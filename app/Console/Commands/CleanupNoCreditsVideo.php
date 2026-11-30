<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class CleanupNoCreditsVideo extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'video:cleanup-low-credits';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remove temporary videos from users with zero credits after 12 hours';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("Iniciando limpeza de vídeos temporários (Saldo Zero)...");

        $tempPath = 'videos/temp';
        
        if (!Storage::exists($tempPath)) {
            $this->warn("Diretório de vídeos temporários não encontrado.");
            return;
        }

        $directories = Storage::directories($tempPath);
        $deletedCount = 0;

        foreach ($directories as $dir) {
            $userId = basename($dir);
            
            // Ignorar guest ou IDs inválidos
            if ($userId === 'guest' || !is_numeric($userId)) {
                continue;
            }

            $user = User::find($userId);
            
            // Se o usuário não existe ou está com saldo zero
            if (!$user || $user->credits <= 0) {
                $files = Storage::files($dir);
                foreach ($files as $file) {
                    $lastModified = Storage::lastModified($file);
                    $fileTime = Carbon::createFromTimestamp($lastModified);
                    
                    // Se o arquivo tem mais de 12 horas
                    if ($fileTime->addHours(12)->isPast()) {
                        Storage::delete($file);
                        $deletedCount++;
                        $this->line("Deletado: {$file} (Usuário {$userId} sem créditos)");
                    }
                }
            }
        }

        $this->info("Limpeza concluída. Total de arquivos removidos: {$deletedCount}");
    }
}
