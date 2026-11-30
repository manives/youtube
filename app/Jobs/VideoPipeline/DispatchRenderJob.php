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

class DispatchRenderJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 120;

    public function __construct(
        public VideoProject $project,
    ) {}

    public function handle(): void
    {
        $this->project->update(['status' => 'rendering']);

        try {
            $manifest = $this->buildRenderManifest();

            $manifestPath = 'youtube-studio/manifests/project_' . $this->project->id . '.json';
            Storage::disk('local')->put($manifestPath, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));

            // Tenta acionar o worker Node.js (media-worker)
            $rendered = $this->invokeMediaWorker($manifestPath);

            if ($rendered) {
                // O worker já gerou o vídeo final; registra o asset
                $finalVideoPath = $manifest['output_path'] ?? null;
                if ($finalVideoPath && Storage::disk('local')->exists($finalVideoPath)) {
                    MediaAsset::create([
                        'video_project_id' => $this->project->id,
                        'type' => 'final_video',
                        'storage_disk' => 'local',
                        'storage_path' => $finalVideoPath,
                        'content_hash' => sha1_file(Storage::disk('local')->path($finalVideoPath)),
                        'provider' => 'media-worker',
                        'meta_json' => [
                            'manifest' => $manifestPath,
                            'format' => 'mp4',
                            'codec' => 'libx264',
                        ],
                    ]);
                }

                $this->project->update(['status' => 'rendered']);
                Log::info('Vídeo renderizado com sucesso', ['project_id' => $this->project->id]);
            } else {
                // Worker não disponível localmente; manifest salvo para processamento externo
                $this->project->update(['status' => 'ready_to_render']);
                Log::warning('Media worker não disponível. Manifest salvo para renderização externa.', [
                    'project_id' => $this->project->id,
                    'manifest_path' => $manifestPath,
                ]);
            }
        } catch (\Throwable $e) {
            Log::error('Erro na renderização', [
                'project_id' => $this->project->id,
                'error' => $e->getMessage(),
            ]);

            $this->project->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
            ]);

            throw $e;
        }
    }

    private function buildRenderManifest(): array
    {
        $project = $this->project->fresh(['scenes.assets']);
        $format = $project->format;

        $scenes = [];
        foreach ($project->scenes as $scene) {
            $ttsAsset = $scene->assets()->where('type', 'tts_audio')->first();
            $imageAsset = $scene->assets()->where('type', 'scene_image')->first();

            $scenes[] = [
                'order_index' => $scene->order_index,
                'chapter_title' => $scene->chapter_title,
                'duration_ms' => $scene->duration_ms,
                'transition_type' => $scene->transition_type,
                'audio_url' => $ttsAsset?->url(),
                'image_url' => $imageAsset?->url(),
                'storage_path' => $imageAsset?->storage_path,
                'storage_disk' => $imageAsset?->storage_disk,
            ];
        }

        // BGM
        $bgmAsset = $project->assets()->where('type', 'bgm_audio')->first();
        // Subtítulo
        $subtitleAsset = $project->assets()->where('type', 'subtitle_srt')->first();

        return [
            'project_id' => $this->project->id,
            'title' => $project->title,
            'format' => $format,
            'resolution' => $format === 'short' ? [1080, 1920] : [1920, 1080],
            'fps' => 30,
            'scenes' => $scenes,
            'bgm' => $bgmAsset ? [
                'url' => $bgmAsset->url(),
                'storage_path' => $bgmAsset->storage_path,
            ] : null,
            'subtitle' => $subtitleAsset ? [
                'url' => $subtitleAsset->url(),
                'storage_path' => $subtitleAsset->storage_path,
            ] : null,
            'output_path' => 'youtube-studio/rendered/project_' . $this->project->id . '.mp4',
            'encoding' => [
                'video_codec' => 'libx264',
                'crf' => 20,
                'preset' => 'medium',
                'pixel_format' => 'yuv420p',
                'audio_codec' => 'aac',
                'audio_bitrate' => '192k',
                'audio_sample_rate' => 48000,
                'loudnorm' => '-14 LUFS',
            ],
        ];
    }

    private function invokeMediaWorker(string $manifestPath): bool
    {
        $manifestFullPath = storage_path('app/' . $manifestPath);

        // Caminho para o worker Node.js (criado na Fase 4)
        $workerScript = base_path('media-worker/src/render.js');

        if (! file_exists($workerScript)) {
            return false;
        }

        try {
            $cmd = sprintf(
                'node %s %s 2>&1',
                escapeshellarg($workerScript),
                escapeshellarg($manifestFullPath)
            );

            $output = shell_exec($cmd);

            return $output !== false && strpos($output, 'RENDER_OK') !== false;
        } catch (\Throwable $e) {
            Log::warning('Erro ao invocar media worker', ['error' => $e->getMessage()]);

            return false;
        }
    }
}
