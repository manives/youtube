<?php

namespace App\Models\YoutubeStudio;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublishJob extends Model
{
    use HasFactory;

    protected $table = 'publish_jobs';

    protected $fillable = [
        'video_project_id',
        'youtube_channel_id',
        'youtube_video_id',
        'youtube_url',
        'scheduled_at',
        'published_at',
        'privacy_status',
        'status',
        'quota_cost',
        'error_log',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'published_at' => 'datetime',
        'quota_cost' => 'integer',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(VideoProject::class);
    }

    public function channel(): BelongsTo
    {
        return $this->belongsTo(YoutubeChannel::class);
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isFailed(): bool
    {
        return $this->status === 'failed';
    }

    public function youtubeWatchUrl(): ?string
    {
        return $this->youtube_video_id
            ? 'https://www.youtube.com/watch?v=' . $this->youtube_video_id
            : null;
    }
}
