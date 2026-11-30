<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PublicationCampaign extends Model
{
    use HasFactory;

    protected $table = 'publication_campaigns';

    protected $fillable = [
        'created_by',
        'title',
        'caption',
        'media_urls',
        'target_type',
        'placement',
        'target_roles',
        'target_platforms',
        'composer_ids',
        'scheduled_for',
        'status',
    ];

    protected $casts = [
        'media_urls'       => 'array',
        'target_roles'     => 'array',
        'target_platforms' => 'array',
        'composer_ids'     => 'array',
        'scheduled_for'    => 'datetime',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function dispatches()
    {
        return $this->hasMany(PublicationDispatch::class, 'campaign_id');
    }

    public function getMetricsAttribute()
    {
        $dispatches = $this->dispatches;
        $total = $dispatches->count();
        $published = $dispatches->where('status', 'published')->count();
        $queued = $dispatches->where('status', 'queued')->count();
        $failed = $dispatches->where('status', 'failed')->count();
        $cancelled = $dispatches->whereIn('status', ['cancelled_by_user', 'cancelled'])->count();
        $unpublished = $dispatches->where('status', 'unpublished')->count();
        $manualDeletion = $dispatches->where('status', 'manual_deletion_required')->count();

        return [
            'total'                    => $total,
            'published'                => $published,
            'queued'                   => $queued,
            'failed'                   => $failed,
            'cancelled'                => $cancelled,
            'unpublished'              => $unpublished,
            'manual_deletion_required' => $manualDeletion,
        ];
    }
}
