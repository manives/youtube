<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Coupon extends Model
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
        'codigo',
        'valor_desconto',
        'percentual_desconto',
        'ativo',
        'utilizado_em',
        'data_validade',
        'reservado_ate',
        'payment_id',
    ];

    protected $casts = [
        'ativo' => 'boolean',
        'utilizado_em' => 'datetime',
        'data_validade' => 'date',
        'valor_desconto' => 'float',
        'percentual_desconto' => 'float',
        'reservado_ate' => 'datetime',
    ];

    protected $appends = [
        'status',
        'tipo_desconto',
        'formatted_discount',
    ];

    /**
     * Pagamento associado ao cupom
     */
    public function payment(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }

    /**
     * Status consolidado do cupom
     */
    public function getStatusAttribute(): string
    {
        if ($this->utilizado_em !== null) {
            return 'used';
        }
        if (!$this->ativo) {
            return 'inactive';
        }
        if ($this->data_validade && now()->startOfDay()->gt($this->data_validade)) {
            return 'expired';
        }
        if ($this->reservado_ate && now()->lt($this->reservado_ate)) {
            return 'reserved';
        }
        return 'active';
    }

    /**
     * Tipo do desconto (percentual ou valor_fixo)
     */
    public function getTipoDescontoAttribute(): string
    {
        return ($this->percentual_desconto && $this->percentual_desconto > 0) ? 'percentual' : 'valor_fixo';
    }

    /**
     * Formatação amigável do valor do desconto
     */
    public function getFormattedDiscountAttribute(): string
    {
        if ($this->percentual_desconto && $this->percentual_desconto > 0) {
            $formattedNumber = floor($this->percentual_desconto) == $this->percentual_desconto 
                ? (int) $this->percentual_desconto 
                : number_format($this->percentual_desconto, 2, ',', '.');
            return $formattedNumber . '%';
        }
        return 'R$ ' . number_format($this->valor_desconto, 2, ',', '.');
    }

    /**
     * Boot method para configurar eventos do modelo
     */
    protected static function boot()
    {
        parent::boot();
    }

    /**
     * Verifica se o cupom está reservado e se a reserva ainda é válida
     */
    public function estaReservado()
    {
        return $this->reservado_ate !== null;
    }

    /**
     * Verifica se o cupom é válido para uso
     * Um cupom é válido se estiver ativo, não tiver sido utilizado ainda,
     * e não estiver com data de validade expirada
     * 
     * LÓGICA DE SEGURANÇA: 
     * - Se o cupom está reservado há menos de 30 minutos, não pode ser usado por outro usuário
     * - Se o cupom foi "utilizado" mas não há pagamento confirmado E a reserva expirou, pode ser reutilizado
     * - Isso evita uso simultâneo mas permite recuperação de cupons órfãos
     */
    public function estaValido($paymentId = null)
    {
        // Se o cupom não estiver ativo
        if (!$this->ativo) {
            return false;
        }
        
        // Se o cupom estiver expirado
        if ($this->data_validade && now()->startOfDay()->gt($this->data_validade)) {
            return false;
        }
        
        // VERIFICAÇÃO DE RESERVA ATIVA (evita uso simultâneo)
        if ($this->reservado_ate && now()->lt($this->reservado_ate)) {
            // Se foi passado um payment_id e é o mesmo do cupom, permitir uso
            if ($paymentId && $this->payment_id && (string)$this->payment_id === (string)$paymentId) {
                Log::info("Cupom {$this->id} está reservado para o mesmo pagamento {$paymentId}");
                return true;
            }
            
            // Cupom está reservado para outro pagamento
            Log::info("Cupom {$this->id} está reservado até {$this->reservado_ate->format('Y-m-d H:i:s')} para pagamento {$this->payment_id}");
            return false;
        }
        
        // LÓGICA DE RECUPERAÇÃO: Verificar se o cupom pode ser liberado
        if ($this->utilizado_em) {
            // Se tem payment_id, verificar se o pagamento foi realmente confirmado
            if ($this->payment_id) {
                $payment = \App\Models\Payment::find($this->payment_id);
                
                // Se não encontrou o pagamento ou o pagamento não foi confirmado (PAID)
                if (!$payment || !in_array($payment->status, ['PAID', 'AUTHORIZED', 'COMPLETED', 'APPROVED'])) {
                    // Verificar se a reserva expirou (30 minutos de segurança)
                    if (!$this->reservado_ate || now()->gt($this->reservado_ate)) {
                        // Liberar o cupom para reutilização apenas se a reserva expirou
                        Log::info("Cupom {$this->id} liberado para reutilização - pagamento não confirmado e reserva expirada", [
                            'cupom_id' => $this->id,
                            'payment_id' => $this->payment_id,
                            'payment_status' => $payment ? $payment->status : 'não encontrado',
                            'reservado_ate' => $this->reservado_ate ? $this->reservado_ate->format('Y-m-d H:i:s') : 'null'
                        ]);
                        
                        // Resetar o status do cupom
                        $this->update([
                            'ativo' => true,
                            'utilizado_em' => null,
                            'reservado_ate' => null,
                            'payment_id' => null
                        ]);
                        
                        return true;
                    } else {
                        // Reserva ainda válida, não pode ser usado
                        Log::info("Cupom {$this->id} não pode ser liberado - reserva ainda válida");
                        return false;
                    }
                }
                
                // Se o pagamento foi confirmado, o cupom realmente foi utilizado
                return false;
            } else {
                // Se foi marcado como utilizado mas não tem payment_id associado,
                // verificar se a reserva expirou antes de liberar
                if (!$this->reservado_ate || now()->gt($this->reservado_ate)) {
                    Log::info("Cupom {$this->id} liberado para reutilização - sem payment_id e reserva expirada", [
                        'cupom_id' => $this->id,
                        'reservado_ate' => $this->reservado_ate ? $this->reservado_ate->format('Y-m-d H:i:s') : 'null'
                    ]);
                    
                    $this->update([
                        'ativo' => true,
                        'utilizado_em' => null,
                        'reservado_ate' => null,
                        'payment_id' => null
                    ]);
                    
                    return true;
                } else {
                    // Reserva ainda válida
                    return false;
                }
            }
        }
        
        return true;
    }

    /**
     * Libera a reserva de um cupom quando o tempo expirar ou o pagamento falhar
     */
    public function liberarReserva()
    {
        $this->update([
            'reservado_ate' => null,
            'payment_id' => null
        ]);
    }

    /**
     * Reserva o cupom para um pagamento com verificação de concorrência
     */
    public function reservar($paymentId = null, $minutos = 30)
    {
        // Usar transação para evitar condições de corrida
        return DB::transaction(function () use ($paymentId, $minutos) {
            // Recarregar o modelo para ter os dados mais recentes
            $this->refresh();
            
            // Verificar novamente se o cupom pode ser reservado
            if (!$this->estaValido($paymentId)) {
                throw new \Exception("Cupom não pode ser reservado - já está em uso ou inválido");
            }
            
            // Verificar se já está reservado para outro pagamento
            if ($this->reservado_ate && now()->lt($this->reservado_ate)) {
                Log::info("Cupom {$this->id} está reservado - verificando permissão:", [
                    'cupom_payment_id' => $this->payment_id,
                    'request_payment_id' => $paymentId,
                    'reservado_ate' => $this->reservado_ate->format('Y-m-d H:i:s'),
                    'now' => now()->format('Y-m-d H:i:s')
                ]);
                
                // Se temos payment_id e é diferente do cupom, não pode usar
                if ($paymentId && $this->payment_id && (string)$this->payment_id !== (string)$paymentId) {
                    Log::warning("Cupom {$this->id} bloqueado - payment_id diferente");
                    throw new \Exception("Cupom já está reservado para outro pagamento");
                }
                // Se não temos payment_id mas o cupom tem, não pode usar
                if (!$paymentId && $this->payment_id) {
                    Log::warning("Cupom {$this->id} bloqueado - cupom tem payment_id mas request não");
                    throw new \Exception("Cupom já está reservado para outro pagamento");
                }
                // Se ambos têm o mesmo payment_id, pode atualizar a reserva
                // Se ambos são null, pode reservar
                Log::info("Cupom {$this->id} pode ser usado - mesma sessão ou ambos null");
            }
            
            // Reservar o cupom
            $this->update([
                'reservado_ate' => now()->addMinutes($minutos),
                'payment_id' => $paymentId
            ]);
            
            Log::info("Cupom {$this->id} reservado com sucesso", [
                'payment_id' => $paymentId ?? 'validação inicial',
                'reservado_ate' => now()->addMinutes($minutos)->format('Y-m-d H:i:s')
            ]);
            
            return true;
        });
    }

    /**
     * Confirma o uso do cupom após pagamento confirmado
     */
    public function confirmarUso($paymentId = null)
    {
        // Se não foi passado payment_id, usar o que já está no cupom
        $finalPaymentId = $paymentId ?? $this->payment_id;
        
        $this->update([
            'ativo' => false,
            'utilizado_em' => now(),
            'reservado_ate' => now(),
            'payment_id' => $finalPaymentId
        ]);
        
        Log::info("Cupom {$this->id} confirmado como utilizado", [
            'payment_id' => $finalPaymentId,
            'utilizado_em' => now()->format('Y-m-d H:i:s')
        ]);
    }
}
