<?php

namespace App\Services\YoutubeStudio;

use App\Contracts\YoutubeStudio\YoutubePublisherInterface;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MockYoutubePublisher implements YoutubePublisherInterface
{
    public function uploadVideo(array $params): array
    {
        $videoPath = $params['video_path'];
        $title = $params['title'];
        $privacyStatus = $params['privacy_status'] ?? 'private';

        $disk = 'local';
        $exists = Storage::disk($disk)->exists($videoPath);

        if (! $exists) {
            return [
                'youtube_video_id' => null,
                'youtube_url' => null,
                'quota_cost' => 0,
                'error' => 'Arquivo de vídeo não encontrado: ' . $videoPath,
            ];
        }

        // Simula um ID do YouTube (11 caracteres)
        $videoId = Str::random(11);

        return [
            'youtube_video_id' => $videoId,
            'youtube_url' => 'https://www.youtube.com/watch?v=' . $videoId,
            'quota_cost' => 1600,
            'meta_json' => [
                'title' => $title,
                'privacy_status' => $privacyStatus,
                'source_path' => $videoPath,
                'mock' => true,
            ],
        ];
    }
}
