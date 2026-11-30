<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\User;
use App\Models\Payment;
use App\Models\Financial\LedgerJournalEntry;
use Carbon\Carbon;

class FinancialTransaction extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'financial_transactions';

    protected $fillable = [
        'uuid',
        'order_id',
        'payment_id',
        'buyer_id',
        'type',
        'status',
        'payment_status',
        'amount',
        'currency',
        'payment_method',
        'gateway',
        'gateway_transaction_id',
        'gateway_charge_id',
        'cancellation_window_days',
        'cancellation_deadline',
        'cancellation_status',
        'cancellation_requested_at',
        'paid_at',
        'ledger_journal_entry_id',
        'financial_split_snapshot',
        'metadata',
    ];

    protected $casts = [
        'amount' => 'float',
        'cancellation_window_days' => 'integer',
        'cancellation_deadline' => 'datetime',
        'cancellation_requested_at' => 'datetime',
        'paid_at' => 'datetime',
        'financial_split_snapshot' => 'array',
        'metadata' => 'array',
    ];

    protected $appends = [
        'is_eligible_for_refund',
        'ineligibility_reason',
        'total_refunded_amount',
        'available_refund_amount',
        'is_cancellation_window_open',
    ];

    public function buyer()
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }

    public function items()
    {
        return $this->hasMany(FinancialTransactionItem::class, 'financial_transaction_id');
    }

    public function refunds()
    {
        return $this->hasMany(Refund::class, 'financial_transaction_id');
    }

    public function journalEntry()
    {
        return $this->belongsTo(LedgerJournalEntry::class, 'ledger_journal_entry_id');
    }

    /**
     * Total já estornado (status SUCCEEDED, PROCESSING, APPROVED)
     */
    public function getTotalRefundedAmountAttribute(): float
    {
        return (float) $this->refunds()
            ->whereIn('status', ['SUCCEEDED', 'RECONCILED', 'PROCESSING', 'APPROVED'])
            ->sum('requested_amount');
    }

    /**
     * Valor disponível para novo estorno
     */
    public function getAvailableRefundAmountAttribute(): float
    {
        $available = (float)$this->amount - $this->total_refunded_amount;
        return max(0.0, round($available, 2));
    }

    /**
     * Verifica se a janela de cancelamento contratual de 7 dias está aberta
     */
    public function getIsCancellationWindowOpenAttribute(): bool
    {
        if (!$this->cancellation_deadline) {
            // Se não houver deadline gravada, calcula 7 dias após o pagamento/criação
            $base = $this->paid_at ?? $this->created_at;
            $deadline = $base ? $base->copy()->addDays($this->cancellation_window_days ?? 7)->endOfDay() : null;
            return $deadline ? now()->lte($deadline) : true;
        }

        return now()->lte($this->cancellation_deadline);
    }

    /**
     * Valida elegibilidade completa para estorno
     */
    public function getIsEligibleForRefundAttribute(): bool
    {
        return $this->getIneligibilityReasonAttribute() === null;
    }

    /**
     * Retorna o motivo caso a transação não seja elegível para estorno
     */
    public function getIneligibilityReasonAttribute(): ?string
    {
        // 1. Status de Pagamento
        if (!in_array(strtoupper($this->payment_status), ['PAID', 'COMPLETED', 'AUTHORIZED', 'AVAILABLE', 'APPROVED']) && !in_array(strtoupper($this->status), ['PAID', 'PARTIALLY_REFUNDED'])) {
            return 'Pagamento ainda não confirmado ou cancelado.';
        }

        // 2. Valor disponível
        if ($this->available_refund_amount <= 0.001) {
            return 'Valor já totalmente estornado.';
        }

        // 3. Estorno em processamento
        $hasProcessingRefund = $this->refunds()->whereIn('status', ['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'PROCESSING'])->exists();
        if ($hasProcessingRefund) {
            return 'Estorno já em processamento.';
        }

        // 4. Janela de 7 dias para LICENSING
        if ($this->type === 'LICENSING' && !$this->is_cancellation_window_open) {
            return 'Prazo de 7 dias para cancelamento contratual encerrado.';
        }

        return null;
    }
}
