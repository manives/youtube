<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class CifraJob extends Model
{
    protected $table = 'cifra_jobs';

    protected $fillable = [
        'uuid',
        'user_id',
        'track_id',
        'title',
        'original_filename',
        'original_path',
        'audio_url',
        'subtitle_path',
        'subtitle_text',
        'auto_transcribe',
        'mode',
        'display_mode',
        'forced_key',
        'job_type',
        'melody_notes',
        'bpm',
        'status',
        'progress',
        'status_message',
        'worker_id',
        'output_dir',
        'result_data',
        'transcription_data',
        'error_message',
        'attempts',
        'max_attempts',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'auto_transcribe' => 'boolean',
        'melody_notes' => 'array',
        'result_data' => 'array',
        'transcription_data' => 'array',
        'progress' => 'integer',
        'attempts' => 'integer',
        'max_attempts' => 'integer',
        'bpm' => 'float',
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function track(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'track_id');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isProcessing(): bool
    {
        return in_array($this->status, ['downloading', 'transcribing', 'processing', 'uploading']);
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isFailed(): bool
    {
        return $this->status === 'failed';
    }
}
