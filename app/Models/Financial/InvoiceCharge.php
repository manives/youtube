<?php

namespace App\Models\Financial;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class InvoiceCharge extends Model
{
    use HasFactory, SoftDeletes, LogsActivity;

    protected $table = 'invoice_charges';

    protected $fillable = [
        'invoice_id',
        'user_id',
        'amount',
        'status',
        'event_triggered_at',
        'wallet_transaction_id',
        'ledger_journal_entry_id',
        'financial_event_id',
        'notes',
        'metadata',
    ];

    protected $casts = [
        'amount' => 'string', // Decimal string para precisão Money VO
        'event_triggered_at' => 'datetime',
        'metadata' => 'array',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->dontLogIfAttributesChangedOnly(['updated_at']);
    }

    /**
     * Fatura pai.
     */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }

    /**
     * Compositor devedor da cobrança.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Transação no livro-caixa (carteira do usuário).
     */
    public function walletTransaction(): BelongsTo
    {
        return $this->belongsTo(WalletTransaction::class, 'wallet_transaction_id');
    }

    /**
     * Entrada contábil do journal.
     */
    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(LedgerJournalEntry::class, 'ledger_journal_entry_id');
    }

    /**
     * Evento financeiro gerador.
     */
    public function financialEvent(): BelongsTo
    {
        return $this->belongsTo(FinancialEvent::class, 'financial_event_id');
    }

    /**
     * Escopo para cobranças futuras (pendentes de evento).
     */
    public function scopeFuture($query)
    {
        return $query->whereIn('status', ['pending', 'awaiting_event']);
    }

    /**
     * Escopo para cobranças efetivadas.
     */
    public function scopeEffective($query)
    {
        return $query->where('status', 'effective');
    }

    /**
     * Rótulo amigável do status da cobrança.
     */
    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            'pending', 'awaiting_event' => 'Cobrança Futura',
            'effective' => 'Débito Lançado',
            'paid' => 'Quitada',
            'canceled' => 'Cancelada',
            'refunded' => 'Estornada',
            default => ucfirst($this->status),
        };
    }
}
