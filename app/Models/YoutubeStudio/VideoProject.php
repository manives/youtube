<?php

namespace App\Models\YoutubeStudio;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class VideoProject extends Model
{
    use HasFactory;

    protected $table = 'video_projects';

    protected $fillable = [
        'user_id',
        'youtube_channel_id',
        'title',
        'topic',
        'niche',
        'format',
        'target_duration_sec',
        'voice_id',
        'bgm_style',
        'status',
        'seo_metadata',
        'error_message',
    ];

    protected $casts = [
        'target_duration_sec' => 'integer',
        'seo_metadata' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function channel(): BelongsTo
    {
        return $this->belongsTo(YoutubeChannel::class, 'youtube_channel_id');
    }

    public function scenes(): HasMany
    {
        return $this->hasMany(VideoScene::class)->orderBy('order_index', 'asc');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(MediaAsset::class);
    }

    public function publishJobs(): HasMany
    {
        return $this->hasMany(PublishJob::class);
    }

    public function latestPublishJob(): HasOne
    {
        return $this->hasOne(PublishJob::class)->latestOfMany();
    }

    /**
     * Retorna a duração total estimada do projeto em segundos.
     */
    public function totalDurationSec(): int
    {
        return (int) ($this->target_duration_sec ?? 0);
    }

    /**
     * Retorna o formato como legível (16:9 ou 9:16).
     */
    public function aspectRatio(): string
    {
        return $this->format === 'short' ? '9:16' : '16:9';
    }

    /**
     * Verifica se o projeto está finalizado e pronto para publicação.
     */
    public function isRendered(): bool
    {
        return in_array($this->status, ['rendered', 'published', 'publishing'], true);
    }

    /**
     * Retorna os metadados SEO com valores padrão.
     */
    public function seo(): array
    {
        return array_merge([
            'title' => $this->title,
            'description' => '',
            'tags' => [],
            'chapters' => [],
            'made_for_kids' => false,
            'contains_synthetic_media' => false,
        ], $this->seo_metadata ?? []);
    }
}
