<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class WalletProjectionSnapshot extends Model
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

    protected $table = 'wallet_projection_snapshots';

    const UPDATED_AT = null;

    protected $fillable = [
        'wallet_id',
        'balance_version',
        'ledger_sequence',
        'available_balance',
        'pending_balance',
        'blocked_balance',
        'accounting_balance',
    ];

    protected $casts = [
        'available_balance' => 'string',
        'pending_balance' => 'string',
        'blocked_balance' => 'string',
        'accounting_balance' => 'string',
        'ledger_sequence' => 'integer',
        'balance_version' => 'integer',
    ];

    /**
     * Relação com a Carteira.
     */
    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'wallet_id');
    }
}
