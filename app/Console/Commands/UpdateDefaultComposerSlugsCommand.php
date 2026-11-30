<?php

namespace App\Console\Commands;

use App\Models\ComposerLandpage;
use Illuminate\Console\Command;

class UpdateDefaultComposerSlugsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'vitrine:update-default-slugs {--dry-run : Apenas simular as alterações sem salvar no banco}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Atualiza os slugs das vitrines dos usuários que ainda não customizaram definitivamente para o novo padrão limpo (sem espaço, sem hífen, sem ponto e com ID em caso de duplicidade)';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun = $this->option('dry-run');

        $this->info('🔍 Buscando vitrines virtuais com slugs padrão não customizados...');

        $landpages = ComposerLandpage::where('slug_customized', false)
            ->orWhereNull('slug_customized')
            ->with('user')
            ->get();

        if ($landpages->isEmpty()) {
            $this->info('Nenhuma vitrine pendente de atualização encontrada.');
            return Command::SUCCESS;
        }

        $this->info("Encontradas {$landpages->count()} vitrines com slug não customizado.");
        if ($dryRun) {
            $this->warn('⚠️ MODO SIMULAÇÃO (dry-run): Nenhuma alteração será persistida no banco.');
        }

        $updatedCount = 0;
        $skippedCount = 0;
        $rows = [];

        foreach ($landpages as $landpage) {
            $user = $landpage->user;
            if (!$user) {
                $this->warn("Landpage ID {$landpage->id}: Usuário associado não encontrado. Ignorando.");
                $skippedCount++;
                continue;
            }

            $currentSlug = $landpage->slug;
            $newSlug = ComposerLandpage::generateDefaultSlug($user);

            if ($currentSlug !== $newSlug) {
                $rows[] = [
                    'ID' => $landpage->id,
                    'User ID' => $user->id,
                    'Nome / Artístico' => $user->nome_artistico ?: $user->name,
                    'Slug Anterior' => $currentSlug,
                    'Novo Slug' => $newSlug,
                    'Status' => $dryRun ? 'Simulado' : 'Atualizado',
                ];

                if (!$dryRun) {
                    $landpage->slug = $newSlug;
                    // Mantém slug_customized = false para permitir que o usuário ainda personalize futuramente
                    $landpage->slug_customized = false;
                    $landpage->saveQuietly();
                }

                $updatedCount++;
            } else {
                $skippedCount++;
            }
        }

        if (!empty($rows)) {
            $this->table(['ID', 'User ID', 'Nome / Artístico', 'Slug Anterior', 'Novo Slug', 'Status'], $rows);
        }

        $this->info("✅ Concluído: {$updatedCount} slugs atualizados, {$skippedCount} inalterados.");

        return Command::SUCCESS;
    }
}
