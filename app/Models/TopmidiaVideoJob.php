<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class TopmidiaVideoJob extends Model
{
    protected $table = 'topmidia_video_jobs';

    protected $fillable = [
        'uuid',
        'track_id',
        'user_id',
        'composer_id',
        'format',
        'duration',
        'status',
        'settings',
        'output_url',
        'output_path',
        'worker_id',
        'error_message',
        'attempts',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'settings' => 'array',
        'duration' => 'integer',
        'attempts' => 'integer',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function ($job) {
            if (empty($job->uuid)) {
                $job->uuid = (string) Str::uuid();
            }
        });
    }

    public function track(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'track_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
