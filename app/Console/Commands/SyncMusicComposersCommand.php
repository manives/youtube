<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\MusicTrack;
use App\Models\User;

class SyncMusicComposersCommand extends Command
{
    protected $signature = 'music:sync-composers
                            {--track= : ID específico de uma música para sincronizar}
                            {--dry-run : Apenas exibe as alterações sem gravar no banco}';

    protected $description = 'Sincroniza nomes artísticos e fotos de perfil dos compositores registrados no JSON composers e pivot de todas as músicas.';

    public function handle(): int
    {
        $trackId = $this->option('track');
        $dryRun = $this->option('dry-run');

        $query = MusicTrack::query();
        if ($trackId) {
            $query->where('id', $trackId);
        }

        $tracks = $query->get();
        $this->info("Analisando {$tracks->count()} músicas...");

        $totalUpdatedTracks = 0;
        $totalUpdatedComposers = 0;

        foreach ($tracks as $track) {
            $composers = $track->composers;
            if (is_string($composers)) {
                $composers = json_decode($composers, true);
            }

            if (!is_array($composers) || empty($composers)) {
                continue;
            }

            $trackChanged = false;

            foreach ($composers as &$c) {
                if (!is_array($c)) continue;

                $cId = $c['id'] ?? null;
                if ($cId) {
                    $user = User::find($cId);
                    if ($user) {
                        $expectedName = $user->nome_artistico ?: $user->name;
                        $expectedPhoto = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);

                        if (!empty($expectedName) && ($c['name'] ?? '') !== $expectedName) {
                            $this->line("  [Música #{$track->id} - {$track->title}] Atualizando nome de #{$user->id}: '{$c['name']}' -> '{$expectedName}'");
                            $c['name'] = $expectedName;
                            $trackChanged = true;
                            $totalUpdatedComposers++;
                        }

                        if ($expectedPhoto && ($c['photo'] ?? '') !== $expectedPhoto) {
                            $this->line("  [Música #{$track->id} - {$track->title}] Atualizando foto de #{$user->id}");
                            $c['photo'] = $expectedPhoto;
                            $trackChanged = true;
                        }
                    }
                } else {
                    // Tenta resolver id por nome artístico se id for nulo
                    $rawName = trim($c['name'] ?? '');
                    if (!empty($rawName)) {
                        $nameNorm = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', $rawName));
                        $matchedUser = User::where(function ($q) use ($rawName, $nameNorm) {
                            $q->whereRaw('LOWER(nome_artistico) = ?', [mb_strtolower($rawName)])
                              ->orWhere('nome_artistico_normalizado', $nameNorm);
                        })->whereNull('deleted_at')->first();

                        if ($matchedUser) {
                            $this->line("  [Música #{$track->id} - {$track->title}] Vinculando ID #{$matchedUser->id} para '{$rawName}'");
                            $c['id'] = $matchedUser->id;
                            $c['name'] = $matchedUser->nome_artistico ?: $matchedUser->name;
                            $c['photo'] = $matchedUser->photo_url ?: ($matchedUser->profile_photo ? asset('storage/' . $matchedUser->profile_photo) : null);
                            $trackChanged = true;
                            $totalUpdatedComposers++;
                        }
                    }
                }
            }
            unset($c);

            if ($trackChanged) {
                if (!$dryRun) {
                    $track->withoutEvents(function () use ($track, $composers) {
                        $track->update(['composers' => $composers]);
                    });
                }
                $totalUpdatedTracks++;
            }
        }

        $this->info("Concluído! Músicas atualizadas: {$totalUpdatedTracks}. Compositores atualizados: {$totalUpdatedComposers}.");

        return Command::SUCCESS;
    }
}
