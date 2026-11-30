<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use App\Models\Payment;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class PricingRuleLog extends Model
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
        'pagamento_id',
        'pricing_rule_id',
        'name',
        'type',
        'priority',
        'conditions',
        'config',
        'start_at',
        'end_at'
    ];

    protected $casts = [
        'conditions' => 'array',
        'config' => 'array',
        'start_at' => 'datetime',
        'end_at' => 'datetime',
    ];

    public function pagamento()
    {
        return $this->belongsTo(Payment::class, 'pagamento_id');
    }

    public function originalRule()
    {
        return $this->belongsTo(PricingRule::class, 'pricing_rule_id');
    }
}
