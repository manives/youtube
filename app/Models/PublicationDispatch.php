<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PublicationDispatch extends Model
{
    use HasFactory;

    protected $table = 'publication_dispatches';

    protected $fillable = [
        'campaign_id',
        'connection_id',
        'zernio_post_id',
        'platform_post_url',
        'status',
        'error_message',
        'published_at',
        'manual_deletion_confirmed_at',
    ];

    protected $casts = [
        'published_at'                 => 'datetime',
        'manual_deletion_confirmed_at' => 'datetime',
    ];

    public function campaign()
    {
        return $this->belongsTo(PublicationCampaign::class, 'campaign_id');
    }

    public function connection()
    {
        return $this->belongsTo(SocialConnection::class, 'connection_id');
    }
}
