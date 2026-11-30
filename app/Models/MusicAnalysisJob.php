<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class MusicAnalysisJob extends Model
{
    protected $table = 'music_analysis_jobs';

    protected $fillable = [
        'uuid',
        'user_id',
        'music_id',
        'analysis_id',
        'title',
        'original_filename',
        'original_path',
        'audio_url',
        'source_url',
        'source_type',
        'audio_hash',
        'status',
        'progress',
        'current_stage',
        'status_message',
        'stages_completed',
        'reused_data',
        'worker_id',
        'output_dir',
        'result_data',
        'error_message',
        'attempts',
        'max_attempts',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'stages_completed' => 'array',
        'reused_data'      => 'array',
        'result_data'      => 'array',
        'progress'         => 'integer',
        'attempts'         => 'integer',
        'max_attempts'     => 'integer',
        'started_at'       => 'datetime',
        'completed_at'     => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function ($job) {
            if (empty($job->uuid)) {
                $job->uuid = (string) Str::uuid();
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

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(MusicAnalysis::class, 'analysis_id');
    }
}
