<?php

namespace App\Console\Commands;

use App\Models\MusicTrack;
use App\Services\Audio\AudioPreviewService;
use Illuminate\Console\Command;

class GenerateMusicPreviewsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'musics:generate-previews 
                            {--id= : ID específico de uma faixa}
                            {--force : Forçar a regeração mesmo se a prévia já existir}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera arquivos de prévia ultraleves de 15s e 40s (sem FFmpeg) para reprodução na vitrine';

    /**
     * Execute the console command.
     */
    public function handle(AudioPreviewService $previewService): int
    {
        $startTime = microtime(true);
        $musicId = $this->option('id');
        $force = (bool) $this->option('force');

        $query = MusicTrack::query();
        if ($musicId) {
            $query->where('id', $musicId);
        }

        $tracks = $query->get();
        $totalTracks = $tracks->count();

        if ($totalTracks === 0) {
            $this->warn('Nenhuma música encontrada para processamento.');
            return Command::SUCCESS;
        }

        $this->info("Iniciando geração de prévias (15s e 40s) para {$totalTracks} música(s)...");
        if ($force) {
            $this->warn("Modo --force ativado: Todas as prévias existentes serão regeradas.");
        }

        $bar = $this->output->createProgressBar($totalTracks);
        $bar->start();

        $totalGenerated = 0;
        $totalSkipped = 0;
        $allErrors = [];

        foreach ($tracks as $track) {
            $res = $previewService->generateForTrack($track, $force);
            $totalGenerated += $res['generated_count'];
            $totalSkipped += $res['skipped_count'];

            if (!empty($res['errors'])) {
                $allErrors = array_merge($allErrors, $res['errors']);
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $elapsed = round(microtime(true) - $startTime, 2);

        $this->table(
            ['Métrica', 'Valor'],
            [
                ['Músicas analisadas', $totalTracks],
                ['Arquivos de prévia gerados', $totalGenerated],
                ['Arquivos reutilizados (cache)', $totalSkipped],
                ['Tempo total decorrido', "{$elapsed} segundos"],
            ]
        );

        if (!empty($allErrors)) {
            $this->newLine();
            $this->error('Alguns avisos ou erros ocorreram durante o processamento:');
            foreach (array_slice($allErrors, 0, 10) as $err) {
                $this->line(" - {$err}");
            }
            if (count($allErrors) > 10) {
                $this->line(" ... e mais " . (count($allErrors) - 10) . " avisos.");
            }
        } else {
            $this->info("✔ Todas as prévias foram processadas com sucesso!");
        }

        return Command::SUCCESS;
    }
}
