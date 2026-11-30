<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MusicTranscriptionHistory extends Model
{
    protected $table = 'music_transcription_history';

    protected $fillable = [
        'music_track_id',
        'user_id',
        'assemblyai_transcript_id',
        'transcript_text',
        'transcript_data',
        'params_used',
        'speech_model_used',
        'confidence_avg',
        'word_count',
    ];

    protected $casts = [
        'transcript_data' => 'array',
        'params_used'     => 'array',
        'confidence_avg'  => 'float',
        'word_count'      => 'integer',
    ];

    public function musicTrack()
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
