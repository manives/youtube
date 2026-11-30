<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignArt extends Model
{
    use HasFactory;

    protected $table = 'campaign_arts';

    protected $fillable = [
        'campaign_id',
        'template_id',
        'art_url',
        'aspect_ratio',
        'include_profile_photo',
    ];

    public function campaign()
    {
        return $this->belongsTo(PromotionCampaign::class, 'campaign_id');
    }

    public function template()
    {
        return $this->belongsTo(CampaignTemplate::class, 'template_id');
    }
}
