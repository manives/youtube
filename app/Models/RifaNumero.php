<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaNumero extends Model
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

    use HasFactory, SoftDeletes;

    protected $fillable = [
        'rifa_id',
        'numero',
        'status',
        'reservado_ate',
        'participante_id',
        'comprado_em',
        'payment_id'
    ];

    protected $casts = [
        'reservado_ate' => 'datetime',
        'comprado_em' => 'datetime'
    ];

    /**
     * Relacionamentos
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class);
    }

    public function participante(): BelongsTo
    {
        return $this->belongsTo(RifaParticipante::class);
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    /**
     * Scopes
     */
    public function scopeDisponivel($query)
    {
        return $query->where('status', 'disponivel');
    }

    public function scopeReservado($query)
    {
        return $query->where('status', 'reservado');
    }

    public function scopeVendido($query)
    {
        return $query->where('status', 'vendido');
    }

    public function scopeExpirado($query)
    {
        return $query->where('status', 'reservado')
                   ->where('reservado_ate', '<', now());
    }

    /**
     * Verificar se está disponível
     */
    public function estaDisponivel(): bool
    {
        return $this->status === 'disponivel';
    }

    /**
     * Verificar se está reservado e não expirado
     */
    public function estaReservado(): bool
    {
        return $this->status === 'reservado' && 
               $this->reservado_ate && 
               now()->lt($this->reservado_ate);
    }

    /**
     * Verificar se está vendido
     */
    public function estaVendido(): bool
    {
        return $this->status === 'vendido';
    }

    /**
     * Verificar se a reserva expirou
     */
    public function reservaExpirada(): bool
    {
        return $this->status === 'reservado' && 
               $this->reservado_ate && 
               now()->gte($this->reservado_ate);
    }

    /**
     * Liberar número reservado expirado
     */
    public function liberarReservaExpirada(): bool
    {
        if ($this->reservaExpirada()) {
            $this->update([
                'status' => 'disponivel',
                'reservado_ate' => null,
                'participante_id' => null
            ]);
            return true;
        }
        return false;
    }

    /**
     * Formatar número com zeros à esquerda
     */
    public function getNumeroFormatadoAttribute(): string
    {
        $totalDigitos = strlen((string)$this->rifa->total_numeros - 1);
        return str_pad($this->numero, $totalDigitos, '0', STR_PAD_LEFT);
    }

    /**
     * Obter cor do status
     */
    public function getCorStatusAttribute(): string
    {
        return match($this->status) {
            'disponivel' => 'success',
            'reservado' => 'warning',
            'vendido' => 'danger',
            default => 'secondary'
        };
    }

    /**
     * Obter texto do status
     */
    public function getTextoStatusAttribute(): string
    {
        return match($this->status) {
            'disponivel' => 'Disponível',
            'reservado' => 'Reservado',
            'vendido' => 'Vendido',
            default => 'Indefinido'
        };
    }
}