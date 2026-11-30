<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaPayment extends Model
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

    use HasFactory, SoftDeletes, \App\Traits\EncryptedAttributes;

    /**
     * Campos sensíveis criptografados com AES-256 no banco (LGPD).
     */
    protected array $encryptedAttributes = [
        'customer_cpf',
        'customer_name',
        'customer_email',
        'presenteado_email',
        'presenteado_telefone',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $payment) {
            if (!empty($payment->payment_data) && is_array($payment->payment_data)) {
                $payment->payment_data = Payment::sanitizeSensitivePayload($payment->payment_data);
            }
        });
    }

    /**
     * Os atributos que são atribuíveis em massa.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'reference_id',
        'order_id',
        'charge_id',
        'customer_name',
        'customer_email',
        'customer_cpf',
        'amount',
        'payment_type',
        'status',
        'payment_data',
        'qr_code_image',
        'qr_code',
        'expiration_date',
        'paid_at',
        'cancellation_reason',
        'cancelled_at',
        'manual_clearance',
        'cleared_by',
        'manual_clearance_notes',
        'rifa_id',
        'participante_id',
        'numeros_selecionados',
        'endereco_entrega',
        'eh_presente',
        'presenteado_nome',
        'presenteado_email',
        'presenteado_telefone',
        'presenteado_telefone_ddi',
        'presenteado_foto'
    ];

    /**
     * Os atributos que devem ser convertidos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'amount' => 'float',
        'payment_data' => 'array',
        'numeros_selecionados' => 'array',
        'endereco_entrega' => 'array',
        'paid_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'expiration_date' => 'datetime',
        'manual_clearance' => 'boolean'
    ];

    /**
     * Get the rifa associated with the payment.
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class, 'rifa_id');
    }

    /**
     * Get the participante associated with the payment.
     */
    public function participante(): BelongsTo
    {
        return $this->belongsTo(RifaParticipante::class, 'participante_id');
    }

    /**
     * Get the user who cleared the payment (manual clearance).
     */
    public function clearedBy(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'cleared_by');
    }

    /**
     * Scope para pagamentos pendentes
     */
    public function scopePending($query)
    {
        return $query->where('status', 'PENDING');
    }

    /**
     * Scope para pagamentos pagos
     */
    public function scopePaid($query)
    {
        return $query->where('status', 'PAID');
    }

    /**
     * Scope para pagamentos por rifa
     */
    public function scopeForRifa($query, $rifaId)
    {
        return $query->where('rifa_id', $rifaId);
    }

    /**
     * Scope para pagamentos por participante
     */
    public function scopeForParticipante($query, $participanteId)
    {
        return $query->where('participante_id', $participanteId);
    }
}
