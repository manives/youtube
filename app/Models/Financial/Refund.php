<?php

namespace App\Models\Financial;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\User;
use App\Models\Payment;
use App\Models\Contrato;

class Refund extends Model
{
    use HasFactory;

    protected $table = 'refunds';

    protected $fillable = [
        'uuid',
        'financial_transaction_id',
        'order_id',
        'payment_id',
        'gateway',
        'gateway_transaction_id',
        'gateway_charge_id',
        'gateway_refund_id',
        'refund_type',
        'requested_amount',
        'approved_amount',
        'processed_amount',
        'currency',
        'reason_code',
        'reason_description',
        'status',
        'requested_by',
        'approved_by',
        'requested_at',
        'approved_at',
        'processed_at',
        'completed_at',
        'idempotency_key',
        'policy_type',
        'reversal_journal_entry_id',
        'split_reversal_snapshot',
        'failure_code',
        'failure_message',
        'metadata',
    ];

    protected $casts = [
        'requested_amount' => 'float',
        'approved_amount' => 'float',
        'processed_amount' => 'float',
        'requested_at' => 'datetime',
        'approved_at' => 'datetime',
        'processed_at' => 'datetime',
        'completed_at' => 'datetime',
        'split_reversal_snapshot' => 'array',
        'metadata' => 'array',
    ];

    public function transaction()
    {
        return $this->belongsTo(FinancialTransaction::class, 'financial_transaction_id');
    }

    public function requester()
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }

    public function reversalJournalEntry()
    {
        return $this->belongsTo(LedgerJournalEntry::class, 'reversal_journal_entry_id');
    }

    public function contracts()
    {
        return $this->hasMany(Contrato::class, 'cancellation_refund_id');
    }
}
