<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaCompra extends Model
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
        'participante_id',
        'payment_id',
        'numeros',
        'valor_total',
        'status',
        'reservado_ate',
        'observacoes'
    ];

    protected $casts = [
        'numeros' => 'array',
        'valor_total' => 'decimal:2',
        'reservado_ate' => 'datetime'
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
    public function scopePendente($query)
    {
        return $query->where('status', 'pendente');
    }

    public function scopePago($query)
    {
        return $query->where('status', 'pago');
    }

    public function scopeCancelado($query)
    {
        return $query->where('status', 'cancelado');
    }

    public function scopeExpirado($query)
    {
        return $query->where('status', 'pendente')
                   ->where('reservado_ate', '<', now());
    }

    /**
     * Verificar se está pendente
     */
    public function estaPendente(): bool
    {
        return $this->status === 'pendente';
    }

    /**
     * Verificar se está pago
     */
    public function estaPago(): bool
    {
        return $this->status === 'pago';
    }

    /**
     * Verificar se está cancelado
     */
    public function estaCancelado(): bool
    {
        return $this->status === 'cancelado';
    }

    /**
     * Verificar se expirou
     */
    public function expirou(): bool
    {
        return $this->status === 'pendente' && 
               $this->reservado_ate && 
               now()->gte($this->reservado_ate);
    }

    /**
     * Confirmar pagamento
     */
    public function confirmarPagamento(): bool
    {
        if ($this->estaPendente()) {
            $this->update(['status' => 'pago']);
            
            // Confirmar compra na rifa
            $this->rifa->confirmarCompra($this->numeros, $this->participante_id, $this->payment_id);
            
            return true;
        }
        
        return false;
    }

    /**
     * Cancelar compra
     */
    public function cancelarCompra(): bool
    {
        if ($this->estaPendente()) {
            $this->update(['status' => 'cancelado']);
            
            // Liberar números reservados
            foreach ($this->numeros as $numero) {
                $rifaNumero = $this->rifa->numeros()->where('numero', $numero)->first();
                if ($rifaNumero && $rifaNumero->status === 'reservado') {
                    $rifaNumero->update([
                        'status' => 'disponivel',
                        'reservado_ate' => null,
                        'participante_id' => null
                    ]);
                }
            }
            
            return true;
        }
        
        return false;
    }

    /**
     * Obter quantidade de números
     */
    public function getQuantidadeNumerosAttribute(): int
    {
        return count($this->numeros);
    }

    /**
     * Obter números formatados
     */
    public function getNumerosFormatadosAttribute(): array
    {
        $totalDigitos = strlen((string)$this->rifa->total_numeros - 1);
        
        return array_map(function($numero) use ($totalDigitos) {
            return str_pad($numero, $totalDigitos, '0', STR_PAD_LEFT);
        }, $this->numeros);
    }

    /**
     * Obter texto dos números
     */
    public function getTextoNumerosAttribute(): string
    {
        return implode(', ', $this->numeros_formatados);
    }

    /**
     * Obter cor do status
     */
    public function getCorStatusAttribute(): string
    {
        return match($this->status) {
            'pendente' => 'warning',
            'pago' => 'success',
            'cancelado' => 'danger',
            'reembolsado' => 'info',
            default => 'secondary'
        };
    }

    /**
     * Obter texto do status
     */
    public function getTextoStatusAttribute(): string
    {
        return match($this->status) {
            'pendente' => 'Pendente',
            'pago' => 'Pago',
            'cancelado' => 'Cancelado',
            'reembolsado' => 'Reembolsado',
            default => 'Indefinido'
        };
    }

    /**
     * Calcular valor por número
     */
    public function getValorPorNumeroAttribute(): float
    {
        return $this->quantidade_numeros > 0 ? 
               $this->valor_total / $this->quantidade_numeros : 0;
    }
}