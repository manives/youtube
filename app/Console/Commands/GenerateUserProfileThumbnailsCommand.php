<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\UserProfilePhoto;
use App\Services\ImageThumbnailService;
use Illuminate\Console\Command;

class GenerateUserProfileThumbnailsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'users:generate-thumbnails 
                            {--force : Forçar regeração mesmo se as thumbnails já existirem}
                            {--id= : Processar apenas um usuário específico pelo ID}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera automaticamente derivações responsivas WebP (200, 400, 800, 1200) para as fotos de perfil dos usuários';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $force = $this->option('force');
        $id = $this->option('id');

        $this->info('🎨 Iniciando geração de thumbnails responsivas de fotos de perfil (200px, 400px, 800px, 1200px WebP)...');

        $query = User::whereNotNull('profile_photo')->where('profile_photo', '!=', '');
        if ($id) {
            $query->where('id', $id);
        }

        $users = $query->get();
        $total = $users->count();

        if ($total === 0) {
            $this->warn('Nenhum usuário encontrado com foto de perfil cadastrada.');
            return 0;
        }

        $this->info("Encontrados {$total} usuários com foto de perfil cadastrada.");
        $success = 0;
        $skipped = 0;
        $failed  = 0;

        foreach ($users as $index => $user) {
            $currentNum = $index + 1;
            $name = $user->nome_artistico ?: $user->name;
            $this->output->write("  [{$currentNum}/{$total}] Usuário #{$user->id} ({$name})... ");

            try {
                $results = ImageThumbnailService::generateProfilePhotoThumbnails($user->profile_photo, $force);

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

        // Também processa fotos adicionais da galeria UserProfilePhoto
        $photoQuery = UserProfilePhoto::whereNotNull('photo_url')->where('photo_url', '!=', '');
        if ($id) {
            $photoQuery->where('user_id', $id);
        }
        $extraPhotos = $photoQuery->get();
        $totalExtra = $extraPhotos->count();

        if ($totalExtra > 0) {
            $this->newLine();
            $this->info("Processando {$totalExtra} fotos adicionais de perfil da galeria...");
            foreach ($extraPhotos as $index => $photo) {
                $currentNum = $index + 1;
                $this->output->write("  [{$currentNum}/{$totalExtra}] Foto de Galeria #{$photo->id} (User #{$photo->user_id})... ");

                try {
                    $results = ImageThumbnailService::generateThumbnails($photo->photo_url, $force);
                    if (!empty($results)) {
                        $this->info("✅ OK (" . count($results) . " derivações WebP)");
                        $success++;
                    } else {
                        $this->warn("⚠️ Ignorada / Arquivo inacessível");
                        $skipped++;
                    }
                } catch (\Throwable $e) {
                    $this->error("❌ Erro: " . $e->getMessage());
                    $failed++;
                }
            }
        }

        $this->newLine();
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        $this->info("✨ Processamento de Perfis Concluído!");
        $this->info("   - Sucesso:  {$success}");
        $this->info("   - Ignoradas: {$skipped}");
        $this->info("   - Falhas:   {$failed}");
        $this->info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        return 0;
    }
}
