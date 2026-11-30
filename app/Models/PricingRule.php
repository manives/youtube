<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class PricingRule extends Model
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
        'name', 'type', 'priority', 'is_active', 'start_at', 'end_at', 'conditions', 'config'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'start_at' => 'datetime',
        'end_at' => 'datetime',
        'conditions' => 'array',
        'config' => 'array',
    ];

    /**
     * Scope to only include active rules.
     */
    public function scopeActive($query)
    {
        $now = now();
        return $query->where('is_active', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('start_at')->orWhere('start_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('end_at')->orWhere('end_at', '>=', $now);
            });
    }

    /**
     * Histórico de imagens de campanha vinculadas a esta regra.
     */
    public function campaignImages()
    {
        return $this->hasMany(PricingRuleCampaignImage::class)->latest();
    }

    /**
     * Imagem de campanha atualmente selecionada/ativa.
     */
    public function selectedCampaignImage()
    {
        return $this->hasOne(PricingRuleCampaignImage::class)->where('is_selected', true);
    }

    /**
     * Accessor para obter a imagem de campanha selecionada.
     */
    public function getSelectedCampaignImageAttribute()
    {
        if ($this->relationLoaded('selectedCampaignImage')) {
            return $this->getRelation('selectedCampaignImage');
        }
        if ($this->relationLoaded('campaignImages')) {
            return $this->campaignImages->firstWhere('is_selected', true);
        }
        return $this->selectedCampaignImage()->first();
    }
}
