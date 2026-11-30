<?php

namespace App\Jobs\VideoPipeline;

use App\Contracts\YoutubeStudio\YoutubePublisherInterface;
use App\Models\YoutubeStudio\PublishJob;
use App\Models\YoutubeStudio\VideoProject;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class PublishToYouTubeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 120;

    public function __construct(
        public PublishJob $publishJob,
    ) {}

    public function handle(YoutubePublisherInterface $publisher): void
    {
        $this->publishJob->update(['status' => 'uploading']);

        $project = $this->publishJob->project;
        $finalVideo = $project->assets()->where('type', 'final_video')->first();

        if (! $finalVideo) {
            $this->failPublish('Vídeo final não encontrado para publicação');
            return;
        }

        $thumbnail = $project->assets()->where('type', 'thumbnail')->first();
        $subtitle = $project->assets()->where('type', 'subtitle_srt')->first();

        $seo = $project->seo();

        try {
            $result = $publisher->uploadVideo([
                'video_path' => $finalVideo->storage_path,
                'title' => $seo['title'],
                'description' => $seo['description'],
                'tags' => $seo['tags'] ?? [],
                'privacy_status' => $this->publishJob->privacy_status,
                'made_for_kids' => $seo['made_for_kids'] ?? false,
                'contains_synthetic_media' => $seo['contains_synthetic_media'] ?? false,
                'scheduled_at' => $this->publishJob->scheduled_at,
                'thumbnail_path' => $thumbnail?->storage_path,
                'subtitle_path' => $subtitle?->storage_path,
                'chapters' => $seo['chapters'] ?? [],
            ]);

            if (isset($result['error'])) {
                $this->failPublish($result['error']);
                return;
            }

            $this->publishJob->update([
                'youtube_video_id' => $result['youtube_video_id'],
                'youtube_url' => $result['youtube_url'],
                'quota_cost' => $result['quota_cost'] ?? 1600,
                'published_at' => now(),
                'status' => 'completed',
            ]);

            $project->update(['status' => 'published']);

            Log::info('Vídeo publicado no YouTube', [
                'project_id' => $project->id,
                'youtube_video_id' => $result['youtube_video_id'],
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao publicar no YouTube', [
                'project_id' => $project->id,
                'error' => $e->getMessage(),
            ]);

            $this->failPublish($e->getMessage());

            throw $e;
        }
    }

    private function failPublish(string $error): void
    {
        $this->publishJob->update([
            'status' => 'failed',
            'error_log' => $error,
        ]);

        $this->publishJob->project->update([
            'status' => 'failed',
            'error_message' => $error,
        ]);
    }
}
