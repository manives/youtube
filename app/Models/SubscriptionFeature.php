<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class SubscriptionFeature extends Model
{
    use HasFactory, LogsActivity;

    protected $attributes = [
        'action_cost' => 1,
    ];

    protected $fillable = [
        'name',
        'slug',
        'description',
        'icon',
        'price_per_credit',
        'action_cost',
        'min_credits',
        'max_credits',
        'default_credits',
        'order',
        'active',
    ];

    protected $casts = [
        'price_per_credit' => 'decimal:2',
        'action_cost' => 'integer',
        'min_credits' => 'integer',
        'max_credits' => 'integer',
        'default_credits' => 'integer',
        'order' => 'integer',
        'active' => 'boolean',
    ];

    public function getActionCostAttribute($value): int
    {
        return $value !== null ? (int)$value : 1;
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }
}
