<?php

namespace App\Models\YoutubeStudio;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class YoutubeChannel extends Model
{
    use HasFactory;

    protected $table = 'youtube_channels';

    protected $fillable = [
        'user_id',
        'channel_id',
        'channel_title',
        'thumbnail_url',
        'access_token',
        'refresh_token',
        'token_expires_at',
        'default_language',
        'default_category_id',
        'default_privacy',
    ];

    protected $casts = [
        'token_expires_at' => 'datetime',
    ];

    protected $hidden = [
        'access_token',
        'refresh_token',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function projects(): HasMany
    {
        return $this->hasMany(VideoProject::class);
    }

    public function publishJobs(): HasMany
    {
        return $this->hasMany(PublishJob::class);
    }

    public function isTokenExpired(): bool
    {
        return $this->token_expires_at && $this->token_expires_at->isPast();
    }

    /**
     * Retorna o token de acesso descriptografado.
     */
    public function getDecryptedAccessToken(): ?string
    {
        if (blank($this->access_token)) {
            return null;
        }

        return decrypt($this->access_token);
    }

    /**
     * Armazena o token de acesso criptografado.
     */
    public function setAccessToken(?string $token): void
    {
        $this->access_token = $token ? encrypt($token) : null;
    }

    /**
     * Armazena o refresh token criptografado.
     */
    public function setRefreshToken(?string $token): void
    {
        $this->refresh_token = $token ? encrypt($token) : null;
    }

    /**
     * Retorna o refresh token descriptografado.
     */
    public function getDecryptedRefreshToken(): ?string
    {
        if (blank($this->refresh_token)) {
            return null;
        }

        return decrypt($this->refresh_token);
    }
}
