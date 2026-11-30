<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublisherLicenseSettlement extends Model
{
    use HasFactory;

    protected $table = 'publisher_license_settlements';

    protected $fillable = [
        'payment_id',
        'music_track_id',
        'publisher_id',
        'publisher_user_id',
        'composer_user_id',
        'publisher_share',
        'gross_amount',
        'composer_amount',
        'publisher_amount',
        'status',
        'settled_at',
        'notes',
    ];

    protected $casts = [
        'publisher_share' => 'decimal:2',
        'gross_amount' => 'decimal:2',
        'composer_amount' => 'decimal:2',
        'publisher_amount' => 'decimal:2',
        'settled_at' => 'datetime',
    ];

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }

    public function musicTrack(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(Publisher::class, 'publisher_id');
    }

    public function publisherUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'publisher_user_id');
    }

    public function composerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'composer_user_id');
    }
}
