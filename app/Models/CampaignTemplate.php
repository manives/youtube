<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignTemplate extends Model
{
    use HasFactory;

    protected $table = 'campaign_templates';

    protected $fillable = [
        'title',
        'type',
        'prompt_with_character',
        'prompt_without_character',
        'aspect_ratio',
        'image_url',
        'image_url_without_character',
        'logo_option',
        'logo_opacity',
        'logo_position',
        'logo_size',
        'qr_position',
        'qr_size',
        'url_position',
        'url_font_size',
        'url_bar_height',
        'url_bar_color',
        'url_bar_opacity',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active'       => 'boolean',
        'logo_opacity'    => 'integer',
        'url_bar_height'  => 'integer',
        'url_bar_opacity' => 'integer',
    ];

    /**
     * Escopo para templates ativos.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Escopo para filtrar por tipo (SONG ou PROFILE).
     */
    public function scopeForType($query, string $type)
    {
        return $query->where('type', strtoupper($type));
    }
}
