<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KaraokeScore extends Model
{
    use HasFactory;

    protected $fillable = [
        'music_track_id',
        'user_id',
        'score',
        'rhythm_score',
        'pitch_score',
        'details',
        'recording_url',
    ];

    protected $casts = [
        'score' => 'integer',
        'rhythm_score' => 'float',
        'pitch_score' => 'float',
        'details' => 'array',
    ];

    public function musicTrack()
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}