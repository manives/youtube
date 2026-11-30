<?php

namespace App\Console\Commands;

use App\Models\MusicTrack;
use Illuminate\Console\Command;
use Symfony\Component\Process\Process;

class DetectMusicHarmonicsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'musics:detect-harmonics 
                            {--id= : ID específico de uma faixa}
                            {--force : Forçar redetecção mesmo se o tom/bpm já existirem}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Detecta tonalidade musical (Tom) e andamento (BPM) das faixas de áudio usando o motor de harmonia';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $musicId = $this->option('id');
        $force = (bool) $this->option('force');

        $query = MusicTrack::query();
        if ($musicId) {
            $query->where('id', $musicId);
        }

        $tracks = $query->get();
        if ($tracks->isEmpty()) {
            $this->warn('Nenhuma música encontrada.');
            return Command::SUCCESS;
        }

        $this->info("Analisando harmonia (Tom e BPM) para {$tracks->count()} faixa(s)...");

        $pythonBin = 'python3';
        $pythonCandidates = [
            base_path('cifra_engine/.venv/bin/python'),
            base_path('cifra_engine/.venv/bin/python3'),
            '/usr/local/bin/python3',
            '/usr/bin/python3',
            'python3',
        ];
        foreach ($pythonCandidates as $cand) {
            if (file_exists($cand) && is_executable($cand)) {
                $pythonBin = $cand;
                break;
            }
        }

        $successCount = 0;

        foreach ($tracks as $track) {
            $meta = (array) ($track->metadata ?? []);
            if (!$force && !empty($meta['tom']) && !empty($meta['bpm'])) {
                $this->line("  [#{$track->id}] {$track->title}: Já possui Tom ({$meta['tom']}) e BPM ({$meta['bpm']}). Ignorando.");
                continue;
            }

            $relAudio = $track->audio_file ?: $track->pre_guia_file ?: $track->playback_file;
            if (!$relAudio) {
                $this->warn("  [#{$track->id}] {$track->title}: Sem arquivo de áudio.");
                continue;
            }

            $fullPath = storage_path("app/public/{$relAudio}");
            if (!file_exists($fullPath)) {
                $this->warn("  [#{$track->id}] {$track->title}: Arquivo não encontrado no disco: {$fullPath}");
                continue;
            }

            $script = <<<'PY'
import sys, json
sys.path.append('cifra_engine')
from app.music.key_detection import ChromaKeyDetector
from app.music.bpm_detection import SpectralBPMDetector

audio_path = sys.argv[1]
k = ChromaKeyDetector().detect(audio_path)
b, _ = SpectralBPMDetector().detect(audio_path)

key_str = f"{k.key}m" if k.mode == "minor" else k.key
bpm_val = int(round(b))

print(json.dumps({"tom": key_str, "musical_key": key_str, "mode": k.mode, "bpm": bpm_val}))
PY;

            $process = new Process([$pythonBin, '-c', $script, $fullPath], base_path());
            $process->setTimeout(60);
            $process->run();

            if ($process->isSuccessful()) {
                $output = trim($process->getOutput());
                $res = json_decode($output, true);
                if ($res && isset($res['tom'])) {
                    $meta['tom'] = $res['tom'];
                    $meta['musical_key'] = $res['musical_key'];
                    $meta['musical_mode'] = $res['mode'];
                    $meta['bpm'] = $res['bpm'];
                    $track->metadata = $meta;
                    $track->saveQuietly();
                    $this->info("  [#{$track->id}] {$track->title} => Tom: {$res['tom']} | BPM: {$res['bpm']}");
                    $successCount++;
                } else {
                    $this->error("  [#{$track->id}] {$track->title}: Resposta inválida: {$output}");
                }
            } else {
                $this->error("  [#{$track->id}] {$track->title}: Falha na execução: " . $process->getErrorOutput());
            }
        }

        $this->info("Concluído! {$successCount} faixa(s) atualizada(s).");
        return Command::SUCCESS;
    }
}
