<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectArt extends Model
{
    protected $table = 'project_arts';

    protected $fillable = [
        'project_id',
        'art_url',
        'link_url',
        'prompt',
        'aspect_ratio',
        'is_active_in_slider',
        'order',
        'created_by',
    ];

    protected $casts = [
        'is_active_in_slider' => 'boolean',
        'order' => 'integer',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
