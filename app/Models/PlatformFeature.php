<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class PlatformFeature extends Model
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

    use HasFactory;

    protected $fillable = [
        'name',
        'key',
        'description',
    ];

    public function consentVersions()
    {
        return $this->belongsToMany(ConsentVersion::class, 'consent_version_feature');
    }

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'platform_feature_role');
    }
}
