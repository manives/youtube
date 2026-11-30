<?php

namespace App\Jobs\VideoPipeline;

use App\Contracts\YoutubeStudio\ImageProviderInterface;
use App\Contracts\YoutubeStudio\TtsProviderInterface;
use App\Models\YoutubeStudio\MediaAsset;
use App\Models\YoutubeStudio\VideoScene;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class GenerateSceneAssetsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(
        public VideoScene $scene,
    ) {}

    public function handle(TtsProviderInterface $tts, ImageProviderInterface $image): void
    {
        $this->scene->update(['status' => 'processing']);

        $project = $this->scene->project;
        $format = $project->format;
        $width = $format === 'short' ? 1080 : 1920;
        $height = $format === 'short' ? 1920 : 1080;

        try {
            // 1. Gera áudio TTS da narração
            $ttsResult = $tts->synthesize([
                'text' => $this->scene->narration_text,
                'voice_id' => $project->voice_id,
                'language' => $project->seo_metadata['language'] ?? 'pt-BR',
            ]);

            // 2. Mede duração real via ffprobe (se disponível)
            $durationMs = $this->measureAudioDuration($ttsResult['storage_path'], $ttsResult['storage_disk']);
            if ($durationMs) {
                $ttsResult['duration_ms'] = $durationMs;
                $this->scene->update(['duration_ms' => $durationMs]);
            } else {
                $this->scene->update(['duration_ms' => $ttsResult['duration_ms'] ?? null]);
            }

            // 3. Salva asset de áudio TTS
            MediaAsset::create([
                'video_project_id' => $project->id,
                'video_scene_id' => $this->scene->id,
                'type' => 'tts_audio',
                'storage_disk' => $ttsResult['storage_disk'],
                'storage_path' => $ttsResult['storage_path'],
                'content_hash' => sha1($this->scene->narration_text . $project->voice_id),
                'provider' => $ttsResult['provider'],
                'duration_ms' => $ttsResult['duration_ms'],
                'file_size_bytes' => $ttsResult['file_size_bytes'] ?? null,
                'meta_json' => $ttsResult['meta_json'] ?? null,
            ]);

            // 4. Gera imagem da cena
            $imageResult = $image->generateImage([
                'prompt' => $this->scene->visual_prompt ?? '',
                'width' => $width,
                'height' => $height,
            ]);

            // 5. Salva asset de imagem
            MediaAsset::create([
                'video_project_id' => $project->id,
                'video_scene_id' => $this->scene->id,
                'type' => 'scene_image',
                'storage_disk' => $imageResult['storage_disk'],
                'storage_path' => $imageResult['storage_path'],
                'content_hash' => sha1($this->scene->visual_prompt . $width . $height),
                'provider' => $imageResult['provider'],
                'file_size_bytes' => $imageResult['file_size_bytes'] ?? null,
                'meta_json' => $imageResult['meta_json'] ?? null,
            ]);

            $this->scene->update(['status' => 'completed']);

            Log::info('Assets da cena gerados', [
                'scene_id' => $this->scene->id,
                'project_id' => $project->id,
                'duration_ms' => $this->scene->duration_ms,
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao gerar assets da cena', [
                'scene_id' => $this->scene->id,
                'project_id' => $project->id,
                'error' => $e->getMessage(),
            ]);

            $this->scene->update(['status' => 'failed']);

            throw $e;
        }
    }

    private function measureAudioDuration(string $path, string $disk): ?int
    {
        try {
            $contents = Storage::disk($disk)->get($path);
            $temp = tempnam(sys_get_temp_dir(), 'tts_');
            file_put_contents($temp, $contents);

            $cmd = sprintf(
                'ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 %s',
                escapeshellarg($temp)
            );

            $output = shell_exec($cmd);
            @unlink($temp);

            if ($output !== false && is_numeric(trim($output))) {
                return (int) (floatval(trim($output)) * 1000);
            }
        } catch (\Throwable $e) {
            Log::warning('Não foi possível medir duração do áudio', ['error' => $e->getMessage()]);
        }

        return null;
    }
}
