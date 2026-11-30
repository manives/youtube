<?php

namespace App\Contracts\YoutubeStudio;

/**
 * Interface para publicação no YouTube Data API v3.
 */
interface YoutubePublisherInterface
{
    /**
     * Realiza o upload resumível de um vídeo para o YouTube.
     *
     * @param  array{
     *     video_path: string,
     *     title: string,
     *     description: string,
     *     tags: array,
     *     privacy_status: 'private'|'unlisted'|'public',
     *     made_for_kids: bool,
     *     contains_synthetic_media: bool,
     *     scheduled_at?: \DateTimeInterface|null,
     *     thumbnail_path?: string|null,
     *     subtitle_path?: string|null,
     *     chapters?: array,
     * }  $params
     * @return array{
     *     youtube_video_id: string,
     *     youtube_url: string,
     *     quota_cost: int,
     * }
     */
    public function uploadVideo(array $params): array;
}
