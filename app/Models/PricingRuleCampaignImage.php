<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PricingRuleCampaignImage extends Model
{
    protected $fillable = [
        'pricing_rule_id',
        'name',
        'desktop_image_path',
        'mobile_image_path',
        'is_selected',
    ];

    protected $casts = [
        'is_selected' => 'boolean',
    ];

    protected $appends = [
        'desktop_url',
        'mobile_url',
    ];

    /**
     * Relationship with PricingRule
     */
    public function pricingRule(): BelongsTo
    {
        return $this->belongsTo(PricingRule::class);
    }

    /**
     * Desktop image public URL
     */
    public function getDesktopUrlAttribute(): ?string
    {
        if (!$this->desktop_image_path) {
            return null;
        }

        if (str_starts_with($this->desktop_image_path, 'http') || str_starts_with($this->desktop_image_path, '/')) {
            return $this->desktop_image_path;
        }

        return '/storage/' . ltrim($this->desktop_image_path, '/');
    }

    /**
     * Mobile image public URL
     */
    public function getMobileUrlAttribute(): ?string
    {
        if (!$this->mobile_image_path) {
            return null;
        }

        if (str_starts_with($this->mobile_image_path, 'http') || str_starts_with($this->mobile_image_path, '/')) {
            return $this->mobile_image_path;
        }

        return '/storage/' . ltrim($this->mobile_image_path, '/');
    }
}
