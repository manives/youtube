<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class LedgerJournalEntry extends Model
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

    protected $table = 'ledger_journal_entries';

    const UPDATED_AT = null;

    protected $fillable = [
        'journal_uuid',
        'financial_event_id',
        'journal_sequence',
        'source_event_type',
        'journal_type',
        'status',
        'description',
        'total_debit',
        'total_credit',
        'processed_at',
        'settled_at',
    ];

    protected $casts = [
        'total_debit' => 'string',
        'total_credit' => 'string',
        'journal_sequence' => 'integer',
        'processed_at' => 'datetime',
        'settled_at' => 'datetime',
    ];

    /**
     * Relação com o Evento Financeiro original.
     */
    public function financialEvent(): BelongsTo
    {
        return $this->belongsTo(FinancialEvent::class, 'financial_event_id');
    }

    /**
     * Relação com os Lançamentos do Ledger.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class, 'ledger_journal_entry_id');
    }

    /**
     * Relação com os Snapshots de Distribuição Contábil.
     */
    public function snapshots(): HasMany
    {
        return $this->hasMany(FinancialDistributionSnapshot::class, 'ledger_journal_entry_id');
    }
}
