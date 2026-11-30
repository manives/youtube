<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class WalletTransaction extends Model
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

    protected $table = 'wallet_transactions';

    const UPDATED_AT = null;

    protected $fillable = [
        'transaction_uuid',
        'wallet_id',
        'ledger_journal_entry_id',
        'created_by_event_id',
        'reversal_of_transaction_id',
        'ledger_sequence',
        'ledger_account',
        'transaction_type',
        'debit_credit_type',
        'amount',
        'balance_after',
        'ledger_hash',
        'previous_ledger_hash',
        'proof_path',
        'proof_uploaded_at',
        'metadata',
    ];

    protected $casts = [
        'amount' => 'string',
        'balance_after' => 'string',
        'ledger_sequence' => 'integer',
        'metadata' => 'array',
    ];

    /**
     * Relação com a Carteira.
     */
    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'wallet_id');
    }

    /**
     * Relação com o Journal Entry agrupador.
     */
    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(LedgerJournalEntry::class, 'ledger_journal_entry_id');
    }

    /**
     * Relação com o Lançamento estornado (caso seja reversão).
     */
    public function reversalOf(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reversal_of_transaction_id');
    }
}
