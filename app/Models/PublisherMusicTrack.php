<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublisherMusicTrack extends Model
{
    use HasFactory;

    protected $table = 'publisher_music_tracks';

    protected $fillable = [
        'publisher_id',
        'music_track_id',
        'user_id',
        'publisher_share',
        'status',
        'assigned_at',
        'responded_at',
    ];

    protected $casts = [
        'publisher_share' => 'decimal:2',
        'assigned_at' => 'datetime',
        'responded_at' => 'datetime',
    ];

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(Publisher::class);
    }

    public function musicTrack(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
