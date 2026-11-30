<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Setting extends Model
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

    public function shouldLogEvent(string $eventName): bool
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('activity_log')) {
            return false;
        }
        return true;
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

    protected $fillable = ['system', 'key', 'value', 'description'];

    protected static function booted()
    {
        static::saved(function ($setting) {
            $setting->clearSettingCache();
        });

        static::deleted(function ($setting) {
            $setting->clearSettingCache();
        });
    }

    public function clearSettingCache()
    {
        cache()->forget("setting_{$this->key}");
        if ($this->system) {
            cache()->forget("setting_{$this->system}_{$this->key}");
        }
    }
    
    public static function getValue($key, $default = null, $system = null)
    {
        $cacheKey = $system ? "setting_{$system}_{$key}" : "setting_{$key}";
        // Usando cache de 1 minuto em vez de forever para permitir atualizações manuais no DB
        return cache()->remember($cacheKey, 60, function() use ($key, $default, $system) {
            $query = self::where('key', $key);
            if ($system) {
                $query->where('system', $system);
            }
            $setting = $query->first();
            if (!$setting) {
                // Fallback to match by key across any system
                $setting = self::where('key', $key)->first();
            }
            return $setting ? $setting->value : $default;
        });
    }

    /**
     * Retorna o valor de uma configuração como booleano (true/false).
     */
    public static function getBoolean($key, $default = false, $system = null): bool
    {
        $value = self::getValue($key, null, $system);
        if ($value === null && $system !== null) {
            // Fallback para configuração global caso não definida no sistema
            $value = self::getValue($key, null, null);
        }
        if ($value === null) {
            return (bool) $default;
        }
        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }


    public function group()
    {
        return $this->belongsTo(SettingGroup::class, 'system', 'slug');
    }
}
