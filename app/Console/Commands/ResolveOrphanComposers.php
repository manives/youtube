<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\MusicTrack;
use App\Models\User;

class ResolveOrphanComposers extends Command
{
    protected $signature   = 'composers:resolve-orphans
                                {--dry-run : Apenas mostra o que seria alterado, sem salvar}
                                {--force : Resolve mesmo quando há apenas 1 match, sem confirmar individualmente}';
    protected $description = 'Resolve compositores sem id nas músicas, fazendo match por nome APENAS quando há exatamente 1 usuário cadastrado com aquele nome (sem ambiguidade). Homônimos são sinalizados e ignorados.';

    public function handle(): int
    {
        $dryRun = $this->option('dry-run');
        $force  = $this->option('force');

        $this->info('Buscando músicas com compositores sem id...');

        $tracks = MusicTrack::whereNotNull('composers')->get(['id', 'title', 'composers']);
        $this->info("Total de músicas encontradas: {$tracks->count()}");

        $totalFixed    = 0;
        $totalSkipped  = 0;
        $totalTracks   = 0;

        // Pré-carrega todos os usuários ativos
        $allUsers = User::where(function ($q) {
            $q->whereNull('is_blocked')->orWhere('is_blocked', false);
        })->get(['id', 'name', 'nome_artistico']);

        // Indexa por nome → lista de usuários (para detectar homônimos)
        $byName = [];
        foreach ($allUsers as $user) {
            foreach (array_filter([
                mb_strtolower(trim($user->nome_artistico ?? '')),
                mb_strtolower(trim($user->name)),
            ]) as $key) {
                $byName[$key][] = $user;
            }
        }

        foreach ($tracks as $track) {
            $composers = $track->composers;

            if (is_string($composers)) {
                $composers = json_decode($composers, true);
            }

            if (!is_array($composers) || empty($composers)) {
                continue;
            }

            $changed = false;

            foreach ($composers as $i => $c) {
                if (!is_array($c)) continue;

                $id = isset($c['id']) ? (int) $c['id'] : 0;
                if ($id > 0) continue; // já tem id válido — não mexe

                $name = mb_strtolower(trim($c['name'] ?? ''));
                if (empty($name)) continue;

                $matches = $byName[$name] ?? [];

                if (count($matches) === 0) {
                    // Nenhum usuário com esse nome — permanece pendente
                    $this->line(sprintf(
                        "  <comment>[Música %d]</comment> \"%s\" → Compositor \"%s\" → <fg=yellow>Nenhum usuário encontrado, permanece pendente</>",
                        $track->id, $track->title, $c['name']
                    ));
                    $totalSkipped++;
                    continue;
                }

                if (count($matches) > 1) {
                    // Homônimos — NÃO resolve automaticamente
                    $ids = implode(', ', array_map(fn($u) => "#{$u->id} ({$u->name})", $matches));
                    $this->error(sprintf(
                        "  [Música %d] \"%s\" → Compositor \"%s\" → HOMÔNIMOS ENCONTRADOS (%s). Resolva manualmente pelo dropdown de busca.",
                        $track->id, $track->title, $c['name'], $ids
                    ));
                    $totalSkipped++;
                    continue;
                }

                // Exatamente 1 match — seguro para resolver
                $matched = $matches[0];

                $this->line(sprintf(
                    "  <info>[Música %d]</info> \"%s\" → Compositor \"%s\" → User #%d (%s)",
                    $track->id, $track->title, $c['name'],
                    $matched->id, $matched->nome_artistico ?: $matched->name
                ));

                if (!$dryRun) {
                    $composers[$i]['id']   = $matched->id;
                    $composers[$i]['name'] = $matched->nome_artistico ?: $matched->name;
                    unset($composers[$i]['is_registered']);
                }

                $changed = true;
                $totalFixed++;
            }

            if ($changed && !$dryRun) {
                $track->update(['composers' => $composers]);
                $totalTracks++;
            }
        }

        $this->newLine();

        if ($dryRun) {
            $this->warn('Modo dry-run: nenhuma alteração foi salva.');
        }

        $this->info("Compositores resolvidos : {$totalFixed}");
        $this->warn("Ignorados (sem match ou homônimos): {$totalSkipped}");
        if (!$dryRun) {
            $this->info("Músicas atualizadas     : {$totalTracks}");
        }

        if ($totalSkipped > 0) {
            $this->newLine();
            $this->comment('⚠  Para homônimos: o dono da música deve abrir a edição e selecionar o compositor correto pelo dropdown de busca (que salva o id).');
        }

        return Command::SUCCESS;
    }
}
