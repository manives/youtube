<?php

namespace App\Jobs\VideoPipeline;

use App\Contracts\YoutubeStudio\ImageProviderInterface;
use App\Models\YoutubeStudio\MediaAsset;
use App\Models\YoutubeStudio\VideoProject;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class GenerateProjectExtrasJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(
        public VideoProject $project,
    ) {}

    public function handle(ImageProviderInterface $image): void
    {
        try {
            // Gera thumbnail (1280x720)
            $thumbnailResult = $image->generateImage([
                'prompt' => 'Thumbnail for YouTube video: ' . $this->project->title . '. ' . $this->project->topic,
                'width' => 1280,
                'height' => 720,
            ]);

            MediaAsset::create([
                'video_project_id' => $this->project->id,
                'type' => 'thumbnail',
                'storage_disk' => $thumbnailResult['storage_disk'],
                'storage_path' => $thumbnailResult['storage_path'],
                'content_hash' => sha1($this->project->title . 'thumbnail'),
                'provider' => $thumbnailResult['provider'],
                'file_size_bytes' => $thumbnailResult['file_size_bytes'] ?? null,
                'meta_json' => $thumbnailResult['meta_json'] ?? null,
            ]);

            // Prepara BGM (placeholder - em produção viria de um provedor de áudio)
            // Por enquanto deixamos como pendente para ser configurado posteriormente

            $this->project->update(['status' => 'ready_to_render']);

            Log::info('Extras do projeto gerados', [
                'project_id' => $this->project->id,
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao gerar extras', [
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
}
