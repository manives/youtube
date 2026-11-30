<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\MusicTrack;
use App\Services\NotificationService;

class SendPendingCoauthorNotifications extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'music:notify-pending-coauthors {--force : Dispara as notificações sem pedir confirmação}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Verifica e dispara as notificações em 3 níveis (Sino, E-mail, Web Push) para coautores de músicas que ainda não foram notificados';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("🔍 Analisando obras musicais e parceiros cadastrados...");

        $tracks = MusicTrack::with(['uploader', 'composersPivot'])->get();
        $totalTracks = $tracks->count();

        $this->output->progressStart($totalTracks);

        foreach ($tracks as $track) {
            try {
                NotificationService::notifyAllCoauthorsOnNewMusic($track);
            } catch (\Throwable $e) {
                $this->error("\nErro ao processar música #{$track->id} ({$track->title}): " . $e->getMessage());
            }
            $this->output->progressAdvance();
        }

        $this->output->progressFinish();

        $this->info("✅ Verificação e envio de notificações para coautores concluídos com sucesso!");
        return Command::SUCCESS;
    }
}
