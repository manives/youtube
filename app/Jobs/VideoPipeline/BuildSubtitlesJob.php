<?php

namespace App\Jobs\VideoPipeline;

use App\Models\YoutubeStudio\MediaAsset;
use App\Models\YoutubeStudio\VideoProject;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class BuildSubtitlesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(
        public VideoProject $project,
    ) {}

    public function handle(): void
    {
        try {
            $scenes = $this->project->scenes()->where('status', 'completed')->get();

            if ($scenes->isEmpty()) {
                throw new \RuntimeException('Nenhuma cena concluída para gerar legendas');
            }

            $srtContent = $this->buildSrt($scenes);
            $fileName = 'subtitles_' . $this->project->id . '.srt';
            $storagePath = 'youtube-studio/subtitles/' . $fileName;

            Storage::disk('local')->put($storagePath, $srtContent);

            MediaAsset::create([
                'video_project_id' => $this->project->id,
                'type' => 'subtitle_srt',
                'storage_disk' => 'local',
                'storage_path' => $storagePath,
                'content_hash' => sha1($srtContent),
                'provider' => 'internal',
                'meta_json' => [
                    'scenes_count' => $scenes->count(),
                    'format' => 'srt',
                ],
            ]);

            Log::info('Legendas geradas', [
                'project_id' => $this->project->id,
                'scenes_count' => $scenes->count(),
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao gerar legendas', [
                'project_id' => $this->project->id,
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }

    private function buildSrt($scenes): string
    {
        $lines = [];
        $index = 1;
        $currentMs = 0;

        foreach ($scenes as $scene) {
            $narration = $scene->narration_text;
            $durationMs = $scene->duration_ms ?? 5000;

            // Quebra o texto em blocos de até 42 caracteres por linha
            $blocks = $this->wrapText($narration, 42);

            foreach ($blocks as $blockIndex => $block) {
                // Cada bloco recebe uma fatia proporcional da duração da cena
                $blockDuration = max(500, (int) ($durationMs / count($blocks)));
                $startMs = $currentMs + ($blockIndex * $blockDuration);
                $endMs = $startMs + $blockDuration;

                $lines[] = $index++;
                $lines[] = $this->formatTimestamp($startMs) . ' --> ' . $this->formatTimestamp($endMs);
                $lines[] = $block;
                $lines[] = '';
            }

            $currentMs += $durationMs;
        }

        return implode("\n", $lines);
    }

    private function wrapText(string $text, int $maxChars): array
    {
        $words = explode(' ', $text);
        $blocks = [];
        $current = '';

        foreach ($words as $word) {
            $candidate = $current ? ($current . ' ' . $word) : $word;

            if (strlen($candidate) <= $maxChars) {
                $current = $candidate;
            } else {
                if ($current) {
                    $blocks[] = $current;
                }
                $current = $word;
            }
        }

        if ($current) {
            $blocks[] = $current;
        }

        return $blocks;
    }

    private function formatTimestamp(int $ms): string
    {
        $hours = floor($ms / 3600000);
        $minutes = floor(($ms % 3600000) / 60000);
        $seconds = floor(($ms % 60000) / 1000);
        $milliseconds = $ms % 1000;

        return sprintf('%02d:%02d:%02d,%03d', $hours, $minutes, $seconds, $milliseconds);
    }
}
