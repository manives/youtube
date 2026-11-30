<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SocialConnection extends Model
{
    use HasFactory;

    protected $table = 'social_connections';

    protected $fillable = [
        'user_id',
        'user_role',
        'zernio_account_id',
        'zernio_profile_id',
        'platform',
        'profile_handle',
        'profile_avatar_url',
        'auto_publish_enabled',
        'status',
        'connected_at',
        'revoked_at',
    ];

    protected $casts = [
        'auto_publish_enabled' => 'boolean',
        'connected_at'         => 'datetime',
        'revoked_at'           => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function dispatches()
    {
        return $this->hasMany(PublicationDispatch::class, 'connection_id');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeEligibleForPublishing($query)
    {
        return $query->where('status', 'active')->where('auto_publish_enabled', true);
    }

    public function scopeForRole($query, $role)
    {
        return $query->where('user_role', $role);
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function isRevoked(): bool
    {
        return $this->status === 'revoked';
    }

    public function isExpired(): bool
    {
        return $this->status === 'expired_token';
    }
}
