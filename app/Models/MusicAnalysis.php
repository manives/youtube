<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class MusicAnalysis extends Model
{
    protected $table = 'music_analyses';

    protected $fillable = [
        'uuid',
        'user_id',
        'music_id',
        'title',
        'original_filename',
        'audio_path',
        'source_url',
        'source_type',
        'audio_hash',
        'version',
        'technical_data',
        'genre_data',
        'instruments_data',
        'rhythm_data',
        'bass_data',
        'guitars_data',
        'keyboards_data',
        'vocals_data',
        'harmony_data',
        'structure_data',
        'production_data',
        'mix_data',
        'confidence_scores',
        'ai_interpretation',
        'prompts',
        'full_profile',
        'cifra_job_id',
        'stem_job_id',
    ];

    protected $casts = [
        'technical_data'    => 'array',
        'genre_data'        => 'array',
        'instruments_data'  => 'array',
        'rhythm_data'       => 'array',
        'bass_data'         => 'array',
        'guitars_data'      => 'array',
        'keyboards_data'    => 'array',
        'vocals_data'       => 'array',
        'harmony_data'      => 'array',
        'structure_data'    => 'array',
        'production_data'   => 'array',
        'mix_data'          => 'array',
        'confidence_scores' => 'array',
        'ai_interpretation' => 'array',
        'prompts'           => 'array',
        'full_profile'      => 'array',
    ];

    protected $appends = ['structured_profile'];

    public function getStructuredProfileAttribute()
    {
        return $this->full_profile;
    }

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function music(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'music_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(MusicAnalysisJob::class, 'analysis_id');
    }

    public function cifraJob(): BelongsTo
    {
        return $this->belongsTo(CifraJob::class, 'cifra_job_id');
    }

    public function stemJob(): BelongsTo
    {
        return $this->belongsTo(StemJob::class, 'stem_job_id');
    }
}
