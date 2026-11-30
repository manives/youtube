<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class ConsentVersion extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->logExcept(['password', 'remember_token', 'deleted_at', 'updated_at']);
    }

    public static function bootSoftDeletes()
    {
        if (app()->runningInConsole()) {
            if (\Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at')) {
                static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
            }
            return;
        }

        static $hasColumn = null;
        if ($hasColumn === null) {
            $hasColumn = \Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at');
        }

        if ($hasColumn) {
            static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
        }
    }

    use SoftDeletes;

    protected $fillable = [
        'type', 
        'owner_type',
        'user_id',
        'title', 
        'legal_template_id', 
        'version', 
        'description', 
        'content_html', 
        'custom_logo_path',
        'custom_watermark_path',
        'custom_watermark_orientation',
        'custom_watermark_opacity',
        'summary', 
        'published_at', 
        'is_global', 
        'is_v2_enabled', 
        'context_key'
    ];

    protected $appends = [
        'custom_logo_url',
        'custom_watermark_url',
    ];

    public function getCustomLogoUrlAttribute()
    {
        if ($this->custom_logo_path) {
            return asset('storage/' . $this->custom_logo_path);
        }
        return null;
    }

    public function getCustomWatermarkUrlAttribute()
    {
        if ($this->custom_watermark_path) {
            return asset('storage/' . $this->custom_watermark_path);
        }
        return null;
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function scopePlatform($query)
    {
        return $query->where('owner_type', 'plataforma');
    }

    public function scopeEditora($query, $userId = null)
    {
        $q = $query->where('owner_type', 'editora');
        if ($userId) {
            $q->where('user_id', $userId);
        }
        return $q;
    }

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'consent_version_role');
    }

    public function features()
    {
        return $this->belongsToMany(PlatformFeature::class, 'consent_version_feature');
    }

    /**
     * Compatibilidade retroativa para views que acessam terms_html em vez de content_html
     */
    public function getTermsHtmlAttribute(): ?string
    {
        return $this->content_html;
    }
}
