<?php

namespace App\Jobs;

use App\Models\MusicTrack;
use App\Models\MusicIndicator;
use App\Services\AIService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class AnalyzeMusicIndicators implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $track;

    /**
     * Create a new job instance.
     */
    public function __construct(MusicTrack $track)
    {
        $this->track = $track;
    }

    /**
     * Execute the job.
     */
    public function handle(AIService $aiService): void
    {
        Log::info("[AnalyzeMusicIndicators] Iniciando análise de indicadores.", ['track_id' => $this->track->id]);

        // Garantir que exista um registro de indicadores
        $indicator = MusicIndicator::firstOrCreate(
            ['music_track_id' => $this->track->id],
            ['status' => 'pending']
        );

        $indicator->update(['status' => 'processing']);

        try {
            $result = $aiService->analyzeIndicators($this->track);

            // Conversão automática da pontuação de complexidade para categoria textual (Filtro)
            if (isset($result['linguistic_features']['complexity_score'])) {
                $score = (float) $result['linguistic_features']['complexity_score'];
                if ($score < 0.4) {
                    $result['complexity'] = 'Baixa';
                } elseif ($score < 0.7) {
                    $result['complexity'] = 'Média';
                } else {
                    $result['complexity'] = 'Alta';
                }
            }

            $indicator->update([
                'result' => $result,
                'status' => 'completed',
                'error' => null
            ]);

            // Detecta e salva automaticamente Tom e BPM da faixa
            try {
                \Illuminate\Support\Facades\Artisan::call('musics:detect-harmonics', ['--id' => $this->track->id]);
            } catch (\Throwable $harmonicsEx) {
                Log::warning("[AnalyzeMusicIndicators] Aviso ao detectar harmônicos: " . $harmonicsEx->getMessage());
            }

            Log::info("[AnalyzeMusicIndicators] Análise concluída com sucesso.", ['track_id' => $this->track->id]);

        } catch (\Exception $e) {
            Log::error("[AnalyzeMusicIndicators] Erro na análise.", [
                'track_id' => $this->track->id,
                'error' => $e->getMessage()
            ]);

            $indicator->update([
                'status' => 'failed',
                'error' => $e->getMessage()
            ]);
        }
    }
}
