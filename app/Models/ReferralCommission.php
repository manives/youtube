<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReferralCommission extends Model
{
    use HasFactory;

    protected $fillable = [
        'composer_id',
        'promoter_id',
        'track_play_id',
        'amount',
        'status',
        'created_at'
    ];

    protected $casts = [
        'amount' => 'decimal:2',
    ];

    public function composer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'composer_id');
    }

    public function promoter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'promoter_id');
    }

    public function trackPlay(): BelongsTo
    {
        return $this->belongsTo(TrackPlay::class);
    }
}
