<?php

namespace App\Http\Controllers\YoutubeStudio;

use App\Http\Controllers\Controller;
use App\Jobs\VideoPipeline\PublishToYouTubeJob;
use App\Models\YoutubeStudio\PublishJob;
use App\Models\YoutubeStudio\VideoProject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublishController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $jobs = $request->user()
            ->videoProjects()
            ->with(['publishJobs.channel'])
            ->get()
            ->pluck('publishJobs')
            ->flatten()
            ->sortByDesc('created_at');

        return response()->json($jobs->values());
    }

    public function publish(Request $request, VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        $finalVideo = $project->assets()->where('type', 'final_video')->first();

        if (! $finalVideo) {
            return response()->json([
                'message' => 'Vídeo final não encontrado. Renderize antes de publicar.',
            ], 422);
        }

        $channelId = $request->validated(['youtube_channel_id'])['youtube_channel_id'] ?? null;

        if (blank($channelId)) {
            $channel = $project->channel ?? $request->user()->youtubeChannels()->first();
            if (! $channel) {
                return response()->json([
                    'message' => 'Nenhum canal do YouTube conectado.',
                ], 422);
            }
            $channelId = $channel->id;
        }

        $publishJob = PublishJob::create([
            'video_project_id' => $project->id,
            'youtube_channel_id' => $channelId,
            'privacy_status' => $request->validated(['privacy_status'])['privacy_status'] ?? 'private',
            'scheduled_at' => $request->validated(['scheduled_at'])['scheduled_at'] ?? null,
            'status' => 'queued',
        ]);

        $project->update(['status' => 'publishing']);

        PublishToYouTubeJob::dispatch($publishJob);

        return response()->json([
            'message' => 'Publicação enfileirada',
            'publish_job_id' => $publishJob->id,
            'youtube_channel_id' => $channelId,
        ]);
    }
}
