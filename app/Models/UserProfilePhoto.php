<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class UserProfilePhoto extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'photo_url',
        'is_active',
        'source',
        'prompt',
        'artistic_direction',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected $appends = ['formatted_photo_url', 'photo_thumbnails'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    protected static function booted()
    {
        static::saved(function ($photo) {
            if ($photo->photo_url) {
                \App\Services\ImageThumbnailService::generateThumbnails($photo->photo_url);
                \App\Services\ImageBrandingService::generateBrandedCopyForStorage($photo->photo_url);
            }
        });

        static::deleting(function ($photo) {
            if ($photo->photo_url) {
                \App\Services\ImageThumbnailService::deleteThumbnails($photo->photo_url);
            }
        });
    }

    public function getPhotoThumbnailsAttribute(): ?array
    {
        if (empty($this->photo_url)) {
            return null;
        }
        return \App\Services\ImageThumbnailService::getThumbnails($this->photo_url);
    }

    public function getFormattedPhotoUrlAttribute()
    {
        if (!$this->photo_url) return null;
        if (str_starts_with($this->photo_url, 'http://') || str_starts_with($this->photo_url, 'https://')) {
            return $this->photo_url;
        }
        $clean = ltrim(str_replace(['public/', 'storage/'], '', $this->photo_url), '/');
        return '/storage/' . $clean;
    }

    public function getSharePhotoUrlAttribute()
    {
        return \App\Services\ImageBrandingService::getBrandedShareUrl($this->photo_url) ?: $this->formatted_photo_url;
    }
}
