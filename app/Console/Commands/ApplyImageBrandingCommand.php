<?php

namespace App\Console\Commands;

use App\Models\MusicTrack;
use App\Models\User;
use App\Models\UserProfilePhoto;
use App\Services\ImageBrandingService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class ApplyImageBrandingCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'images:apply-branding 
                            {--restore : Restaura todas as imagens originais a partir dos backups _original}
                            {--force : Forçar a regeração dos arquivos de compartilhamento}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera arquivos de compartilhamento com logo em pastas separadas (shares/) e restaura originais sem logo na plataforma';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        if ($this->option('restore')) {
            return $this->handleRestore();
        }

        $this->info('🎨 Iniciando geração de imagens de compartilhamento (com logo) em pastas separadas shares/...');
        $startTime = microtime(true);

        $force = (bool) $this->option('force');
        $processedCovers = 0;
        $skippedCovers = 0;
        $processedProfiles = 0;
        $skippedProfiles = 0;
        $processedGallery = 0;

        // 1. Capas de Músicas
        $this->newLine();
        $this->info('🎵 1/3 - Processando Capas de Músicas para Compartilhamento...');
        $tracks = MusicTrack::whereNotNull('cover_image')->get();

        foreach ($tracks as $track) {
            $url = ImageBrandingService::generateBrandedCopyForStorage($track->cover_image, $force);
            if ($url) {
                $processedCovers++;
                $this->line("  ✅ Faixa #{$track->id} ({$track->title}): Imagem de compartilhamento gerada.");
            } else {
                $skippedCovers++;
            }
        }

        // 2. Fotos de Perfil de Usuários
        $this->newLine();
        $this->info('👤 2/3 - Processando Fotos de Perfil para Compartilhamento...');
        $users = User::whereNotNull('profile_photo')->get();

        foreach ($users as $user) {
            $url = ImageBrandingService::generateBrandedCopyForStorage($user->profile_photo, $force);
            if ($url) {
                $processedProfiles++;
                $this->line("  ✅ Usuário #{$user->id} ({$user->name}): Imagem de compartilhamento gerada.");
            } else {
                $skippedProfiles++;
            }
        }

        // 3. Galeria de Fotos de Perfil
        $this->newLine();
        $this->info('🖼️ 3/3 - Processando Galeria de Fotos de Perfil...');
        $photos = UserProfilePhoto::whereNotNull('photo_url')->get();

        foreach ($photos as $photo) {
            $url = ImageBrandingService::generateBrandedCopyForStorage($photo->photo_url, $force);
            if ($url) {
                $processedGallery++;
            }
        }

        $duration = round(microtime(true) - $startTime, 2);

        $this->newLine();
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        $this->info("✨ Processamento Concluído com Sucesso em {$duration}s!");
        $this->info("   - Capas processadas para compartilhamento:   {$processedCovers}");
        $this->info("   - Fotos de perfil para compartilhamento:     {$processedProfiles}");
        $this->info("   - Galeria de perfil para compartilhamento:   {$processedGallery}");
        $this->info('   - Todas as imagens originais na plataforma permanecem sem logo.');
        $this->info('   - Versões de compartilhamento salvas como JPEG otimizado (<300KB) para WhatsApp.');
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        return Command::SUCCESS;
    }

    /**
     * Restaura as imagens originais que foram marcadas com logo a partir de seus backups _original.
     */
    protected function handleRestore(): int
    {
        $this->info('🔄 Restaurando imagens originais a partir dos backups _original...');
        $startTime = microtime(true);

        $restored = 0;
        $directories = [
            Storage::disk('public')->path('music-covers'),
            Storage::disk('public')->path('profile-photos'),
            Storage::disk('public')->path('profile_photos'),
            storage_path('app/public/music-covers'),
            storage_path('app/public/profile-photos'),
            storage_path('app/public/profile_photos'),
            public_path('storage/music-covers'),
            public_path('storage/profile-photos'),
            public_path('storage/profile_photos'),
        ];

        $visitedFiles = [];

        foreach ($directories as $dir) {
            if (!is_dir($dir)) continue;

            $files = glob("{$dir}/*_original.*");
            if (!$files) continue;

            foreach ($files as $backupFile) {
                $realBackup = realpath($backupFile);
                if (!$realBackup || in_array($realBackup, $visitedFiles)) {
                    continue;
                }
                $visitedFiles[] = $realBackup;

                // Determina o arquivo de destino original (sem _original)
                $targetFile = preg_replace('/_original\.([a-zA-Z0-9]+)$/', '.$1', $realBackup);

                if ($targetFile && file_exists($targetFile)) {
                    if (@copy($realBackup, $targetFile)) {
                        $restored++;
                        $this->line("  ✅ Restaurado: " . basename($targetFile));
                    }
                }
            }
        }

        $duration = round(microtime(true) - $startTime, 2);

        $this->newLine();
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        $this->info("✨ Restauração Concluída em {$duration}s!");
        $this->info("   - Arquivos originais restaurados com sucesso: {$restored}");
        $this->info('   - As imagens exibidas em toda a plataforma estão agora sem a logo.');
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        return Command::SUCCESS;
    }
}
