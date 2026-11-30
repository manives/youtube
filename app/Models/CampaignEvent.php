<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignEvent extends Model
{
    use HasFactory;

    protected $table = 'campaign_events';

    protected $fillable = [
        'campaign_id',
        'event_type',
        'music_track_id',
        'user_id',
        'session_uuid',
        'ip_address',
        'user_agent',
        'metadata',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];

    public function campaign()
    {
        return $this->belongsTo(PromotionCampaign::class, 'campaign_id');
    }

    public function musicTrack()
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
