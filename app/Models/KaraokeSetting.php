<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KaraokeSetting extends Model
{
    use HasFactory;

    protected $table = 'karaoke_user_settings';

    protected $fillable = [
        'user_id',
        'music_track_id',
        'pitch_semitones',
        'playback_speed',
        'voice_preset',
        'reverb_level',
        'delay_level',
        'voice_volume',
        'playback_volume',
        'monitor_voice',
        'details',
    ];

    protected $casts = [
        'pitch_semitones' => 'integer',
        'playback_speed' => 'float',
        'reverb_level' => 'integer',
        'delay_level' => 'integer',
        'voice_volume' => 'integer',
        'playback_volume' => 'integer',
        'monitor_voice' => 'boolean',
        'details' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function musicTrack()
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }
}
