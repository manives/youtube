<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrackPlay extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_uuid',
        'music_track_id',
        'audition_mode',
        'listener_id',
        'page_owner_id',
        'campaign_id',
        'duration_seconds',
        'is_complete',
        'created_at'
    ];

    protected $casts = [
        'is_complete' => 'boolean',
        'duration_seconds' => 'integer'
    ];

    public function musicTrack(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class);
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(PromotionCampaign::class, 'campaign_id');
    }

    public function listener(): BelongsTo
    {
        return $this->belongsTo(User::class, 'listener_id');
    }

    public function pageOwner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'page_owner_id');
    }
}
