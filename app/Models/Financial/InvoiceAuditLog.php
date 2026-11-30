<?php

namespace App\Models\Financial;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvoiceAuditLog extends Model
{
    use HasFactory;

    protected $table = 'invoice_audit_logs';

    public $timestamps = false;

    protected $fillable = [
        'invoice_id',
        'invoice_charge_id',
        'user_id',
        'action',
        'description',
        'payload',
        'created_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'created_at' => 'datetime',
    ];

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }

    public function charge(): BelongsTo
    {
        return $this->belongsTo(InvoiceCharge::class, 'invoice_charge_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
