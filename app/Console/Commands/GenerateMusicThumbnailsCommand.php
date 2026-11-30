<?php

namespace App\Console\Commands;

use App\Models\MusicTrack;
use App\Services\ImageThumbnailService;
use Illuminate\Console\Command;

class GenerateMusicThumbnailsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'music:generate-thumbnails 
                            {--force : Forçar regeração mesmo se as thumbnails já existirem}
                            {--id= : Processar apenas uma música específica pelo ID}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera automaticamente derivações responsivas WebP (200, 400, 800, 1200) para as capas de músicas';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $force = $this->option('force');
        $id = $this->option('id');

        $this->info('🎨 Iniciando geração de thumbnails responsivas (200px, 400px, 800px, 1200px WebP)...');

        $query = MusicTrack::whereNotNull('cover_image')->where('cover_image', '!=', '');
        if ($id) {
            $query->where('id', $id);
        }

        $tracks = $query->get();
        $total = $tracks->count();

        if ($total === 0) {
            $this->warn('Nenhuma música encontrada com capa cadastrada.');
            return 0;
        }

        $this->info("Encontradas {$total} músicas com capa.");
        $success = 0;
        $skipped = 0;
        $failed  = 0;

        foreach ($tracks as $index => $track) {
            $currentNum = $index + 1;
            $this->output->write("  [{$currentNum}/{$total}] Música #{$track->id} ({$track->title})... ");

            try {
                $results = ImageThumbnailService::generateMusicCoverThumbnails($track->cover_image, $force);

                if (!empty($results)) {
                    $this->info("✅ OK (" . count($results) . " derivações WebP)");
                    $success++;
                } else {
                    $this->warn("⚠️ Ignorada / Arquivo fonte inacessível");
                    $skipped++;
                }
            } catch (\Throwable $e) {
                $this->error("❌ Erro: " . $e->getMessage());
                $failed++;
            }
        }

        $this->newLine();
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        $this->info("✨ Processamento Concluído!");
        $this->info("   - Sucesso:  {$success}");
        $this->info("   - Ignoradas: {$skipped}");
        $this->info("   - Falhas:   {$failed}");
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        return 0;
    }
}
