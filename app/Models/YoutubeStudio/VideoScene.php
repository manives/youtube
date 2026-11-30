<?php

namespace App\Models\YoutubeStudio;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VideoScene extends Model
{
    use HasFactory;

    protected $table = 'video_scenes';

    protected $fillable = [
        'video_project_id',
        'order_index',
        'chapter_title',
        'narration_text',
        'visual_prompt',
        'transition_type',
        'sfx_cue',
        'duration_ms',
        'status',
    ];

    protected $casts = [
        'order_index' => 'integer',
        'duration_ms' => 'integer',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(VideoProject::class);
    }

    public function assets(): HasMany
    {
        return $this->hasMany(MediaAsset::class)->whereNull('video_scene_id');
    }

    public function sceneAssets(): HasMany
    {
        return $this->hasMany(MediaAsset::class)->whereNotNull('video_scene_id');
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function formattedDuration(): ?string
    {
        if (blank($this->duration_ms)) {
            return null;
        }

        $totalSeconds = floor($this->duration_ms / 1000);
        $minutes = floor($totalSeconds / 60);
        $seconds = $totalSeconds % 60;
        $milliseconds = $this->duration_ms % 1000;

        return sprintf('%02d:%02d.%03d', $minutes, $seconds, $milliseconds);
    }
}
