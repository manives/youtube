<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class UserSubscription extends Model
{
    use HasFactory, SoftDeletes, LogsActivity;

    protected $fillable = [
        'user_id',
        'plan_id',
        'plan_snapshot',
        'status',
        'billing_cycle',
        'payment_method',
        'price',
        'credits_allocated',
        'current_cycle_start',
        'current_cycle_ends_at',
        'pagbank_subscription_id',
        'pagbank_customer_id',
        'card_brand',
        'card_last_four',
        'card_token',
        'auto_renew',
        'next_plan_id',
        'canceled_at',
        'canceled_reason',
    ];

    protected $casts = [
        'plan_snapshot' => 'array',
        'price' => 'decimal:2',
        'credits_allocated' => 'integer',
        'current_cycle_start' => 'datetime',
        'current_cycle_ends_at' => 'datetime',
        'canceled_at' => 'datetime',
        'auto_renew' => 'boolean',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function plan()
    {
        return $this->belongsTo(SubscriptionPlan::class, 'plan_id');
    }

    public function nextPlan()
    {
        return $this->belongsTo(SubscriptionPlan::class, 'next_plan_id');
    }

    public function isActive(): bool
    {
        return in_array($this->status, ['active', 'scheduled_downgrade']) 
            && ($this->current_cycle_ends_at === null || $this->current_cycle_ends_at->isFuture());
    }

    public function isScheduledDowngrade(): bool
    {
        return $this->status === 'scheduled_downgrade' && !empty($this->next_plan_id);
    }

    public function isPix(): bool
    {
        return strtolower($this->payment_method) === 'pix';
    }

    public function isCreditCard(): bool
    {
        return strtolower($this->payment_method) === 'credit_card';
    }

    public function getDaysRemainingAttribute(): int
    {
        if (!$this->current_cycle_ends_at) {
            return 0;
        }
        $diff = now()->diffInDays($this->current_cycle_ends_at, false);
        return max(0, (int) $diff);
    }

    public function getFormattedPriceAttribute(): string
    {
        return 'R$ ' . number_format((float) $this->price, 2, ',', '.') . '/mês';
    }

    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            'active' => $this->auto_renew ? 'Ativa (Renovação Automática)' : 'Ativa (Ciclo Vigente)',
            'scheduled_downgrade' => 'Downgrade Agendado',
            'pending_payment' => 'Aguardando Pagamento',
            'canceled' => 'Cancelada (Acesso até o fim do ciclo)',
            'expired' => 'Expirada',
            default => ucfirst($this->status),
        };
    }
}
