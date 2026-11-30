<?php

namespace App\Models\Financial;

use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Invoice extends Model
{
    use HasFactory, SoftDeletes, LogsActivity;

    protected $table = 'invoices';

    protected $fillable = [
        'invoice_number',
        'description',
        'service_type',
        'total_amount',
        'status',
        'billing_moment',
        'trigger_event',
        'issue_date',
        'due_date',
        'daily_interest_rate',
        'late_fee_rate',
        'effective_date',
        'created_by',
        'music_track_id',
        'notes',
        'metadata',
    ];

    protected $casts = [
        'total_amount' => 'string', // Decimal string para precisão Money VO
        'issue_date' => 'date',
        'due_date' => 'date',
        'daily_interest_rate' => 'float',
        'late_fee_rate' => 'float',
        'effective_date' => 'datetime',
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
     * Cobranças individuais vinculadas à fatura.
     */
    public function charges(): HasMany
    {
        return $this->hasMany(InvoiceCharge::class, 'invoice_id');
    }

    /**
     * Usuário que criou/lançou a fatura (admin/super-admin).
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Obra musical vinculada (se aplicável).
     */
    public function musicTrack(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    /**
     * Logs de auditoria específicos desta fatura.
     */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(InvoiceAuditLog::class, 'invoice_id')->orderBy('created_at', 'desc');
    }

    /**
     * Escopo para faturas que aguardam determinado evento.
     */
    public function scopeAwaitingEvent($query, string $event = 'LICENCIAMENTO_DA_OBRA')
    {
        return $query->where('billing_moment', 'event_conditioned')
                     ->where('trigger_event', $event)
                     ->whereIn('status', ['awaiting_event', 'pending']);
    }

    /**
     * Escopo para faturas efetivadas.
     */
    public function scopeEffective($query)
    {
        return $query->where('status', 'effective');
    }

    /**
     * Rótulo amigável do status da fatura.
     */
    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            'pending' => 'Pendente',
            'awaiting_event' => $this->billing_moment === 'future_date' ? 'Data Futura' : 'Aguardando Licenciamento',
            'effective' => 'Débito Lançado',
            'paid' => 'Quitada',
            'canceled' => 'Cancelada',
            'refunded' => 'Estornada',
            default => ucfirst($this->status),
        };
    }

    /**
     * Rótulo amigável do momento da cobrança.
     */
    public function getBillingMomentLabelAttribute(): string
    {
        return match ($this->billing_moment) {
            'immediate' => 'Imediata',
            'event_conditioned' => 'Condicionada a Evento',
            'future_date' => 'Data Futura',
            'already_paid' => 'Já Quitada (Ajuste)',
            default => ucfirst(str_replace('_', ' ', $this->billing_moment ?? '')),
        };
    }

    /**
     * Rótulo amigável do tipo de serviço.
     */
    public function getServiceTypeLabelAttribute(): string
    {
        return match ($this->service_type) {
            'producao_musical' => 'Produção Musical',
            'guia_musical' => 'Produção de Guia',
            'arranjo' => 'Arranjo Instrumental',
            'mixagem_masterizacao' => 'Mixagem e Masterização',
            'stems' => 'Extração de Stems',
            default => ucfirst(str_replace('_', ' ', $this->service_type)),
        };
    }
}
