<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class FinancialDistributionRule extends Model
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

    protected $table = 'financial_distribution_rules';

    protected $fillable = [
        'rule_set_id',
        'rule_uuid',
        'rule_name',
        'source_base',
        'destination_account',
        'percentage',
        'priority',
        'is_residual',
        'is_active',
        'effective_from',
        'effective_until'
    ];

    public $timestamps = false;

    protected $casts = [
        'is_residual' => 'boolean',
        'is_active' => 'boolean',
        'percentage' => 'string', // bcmath safety
    ];

    /**
     * Relacionamento com a base de origem.
     */
    public function base(): BelongsTo
    {
        return $this->belongsTo(FinancialDistributionBase::class, 'source_base', 'base_code');
    }

    public function ruleSet(): BelongsTo
    {
        return $this->belongsTo(FinancialRuleSet::class, 'rule_set_id');
    }
}
