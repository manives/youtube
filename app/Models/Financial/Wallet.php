<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\SoftDeletes;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Wallet extends Model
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

    protected $table = 'wallets';

    const UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'tenant_id',
        'available_balance',
        'pending_balance',
        'blocked_balance',
        'accounting_balance',
        'optimistic_version',
        'balance_version',
        'can_withdraw',
        'can_sell',
        'can_receive',
        'can_transfer',
        'freeze_reason',
        'freeze_origin',
        'freeze_at',
        'lock_uuid',
        'locked_at',
    ];

    protected $casts = [
        'available_balance' => 'string', // Money VO usa strings
        'pending_balance' => 'string',
        'blocked_balance' => 'string',
        'accounting_balance' => 'string',
        'can_withdraw' => 'boolean',
        'can_sell' => 'boolean',
        'can_receive' => 'boolean',
        'can_transfer' => 'boolean',
        'freeze_at' => 'datetime',
        'locked_at' => 'datetime',
    ];

    /**
     * Relação com o Usuário.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Relação com as Transações da Carteira.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class, 'wallet_id');
    }

    /**
     * Relação com os Bloqueios Temporários (Holds).
     */
    public function holds(): HasMany
    {
        return $this->hasMany(FinancialHold::class, 'wallet_id');
    }

    /**
     * Relação com os Snapshots de Projeção.
     */
    public function projectionSnapshots(): HasMany
    {
        return $this->hasMany(WalletProjectionSnapshot::class, 'wallet_id');
    }
}
