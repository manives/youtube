<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class SubscriptionPlan extends Model
{
    use HasFactory, SoftDeletes, LogsActivity;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'icon',
        'badge',
        'price',
        'is_custom',
        'applicability',
        'applicability_label',
        'total_credits',
        'features',
        'pagbank_plan_id',
        'order',
        'active',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'is_custom' => 'boolean',
        'total_credits' => 'integer',
        'features' => 'array',
        'order' => 'integer',
        'active' => 'boolean',
    ];

    protected static function booted()
    {
        static::addGlobalScope('ordered', function ($query) {
            $query->orderBy('order', 'asc');
        });
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }

    public function subscriptions()
    {
        return $this->hasMany(UserSubscription::class, 'plan_id');
    }

    public function activeSubscriptions()
    {
        return $this->hasMany(UserSubscription::class, 'plan_id')->where('status', 'active');
    }

    public function getFormattedPriceAttribute(): string
    {
        if ($this->is_custom) {
            return 'Sob Medida';
        }
        return 'R$ ' . number_format((float) $this->price, 2, ',', '.') . '/mês';
    }
}
