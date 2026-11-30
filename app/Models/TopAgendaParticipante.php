<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TopAgendaParticipante extends Model
{
    use HasFactory;

    protected $table = 'top_agenda_participantes';

    // Status do participante na roda
    public const STATUS_PENDENTE = 'pendente';
    public const STATUS_ATIVO = 'ativo'; // Aceito / confirmado
    public const STATUS_DECLINADO = 'declinado';
    public const STATUS_REMOVIDO = 'removido';
    public const STATUS_CANCELADO = 'cancelado';

    public const STATUS_FINANCEIRO_PENDENTE = 'pendente';
    public const STATUS_FINANCEIRO_PAGO = 'pago';
    public const STATUS_FINANCEIRO_ESTORNADO_PARCIAL = 'estornado_parcial';
    public const STATUS_FINANCEIRO_ESTORNADO_INTEGRAL = 'estornado_integral';
    public const STATUS_FINANCEIRO_CANCELADO_PRAZO = 'cancelado_por_prazo';

    protected $fillable = [
        'top_agenda_id',
        'user_id',
        'status',
        'status_financeiro',
        'papel',
        'convidado_por',
        'convidado_em',
        'respondido_em',
        'motivo_recusa',
        'removido_em',
        'removido_por',
        'notificado_em',
        'ultima_reconfirmacao_enviada_em',
        'reconfirmado_em',
        'creditos_investidos',
        'creditos_normais_debited',
        'creditos_rodas_debited',
        'creditos_retidos',
        'creditos_estornados_rodas',
        'pago_em',
        'cancelado_em',
        'metadata',
    ];

    protected $casts = [
        'convidado_em' => 'datetime',
        'respondido_em' => 'datetime',
        'removido_em' => 'datetime',
        'notificado_em' => 'datetime',
        'ultima_reconfirmacao_enviada_em' => 'datetime',
        'reconfirmado_em' => 'datetime',
        'pago_em' => 'datetime',
        'cancelado_em' => 'datetime',
        'creditos_investidos' => 'integer',
        'creditos_normais_debited' => 'integer',
        'creditos_rodas_debited' => 'integer',
        'creditos_retidos' => 'integer',
        'creditos_estornados_rodas' => 'integer',
        'metadata' => 'array',
    ];

    /**
     * Agenda vinculada à participação.
     */
    public function agenda(): BelongsTo
    {
        return $this->belongsTo(TopAgenda::class, 'top_agenda_id');
    }

    /**
     * Compositor participante.
     */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Usuário que enviou o convite.
     */
    public function convidadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'convidado_por');
    }

    /**
     * Usuário que removeu o participante (gerente).
     */
    public function removidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'removido_por');
    }

    /**
     * Regra de negócio: Considera-se ativo o participante que NÃO foi removido
     * e NEM declinou o convite (ou seja, status pendente ou ativo/aceito).
     */
    public function isAtivo(): bool
    {
        return !in_array($this->status, [
            self::STATUS_REMOVIDO,
            self::STATUS_DECLINADO,
            self::STATUS_CANCELADO,
        ], true);
    }

    /**
     * Verifica se a participação foi cancelada (manual ou automaticamente por prazo).
     */
    public function isCancelado(): bool
    {
        return $this->status === self::STATUS_CANCELADO;
    }

    /**
     * Verifica se o participante já aceitou explicitamente a agenda.
     */
    public function isAceito(): bool
    {
        return $this->status === self::STATUS_ATIVO;
    }

    /**
     * Verifica se o convite ainda está pendente de resposta.
     */
    public function isPendente(): bool
    {
        return $this->status === self::STATUS_PENDENTE;
    }

    /**
     * Verifica se o participante declinou o convite.
     */
    public function isDeclinado(): bool
    {
        return $this->status === self::STATUS_DECLINADO;
    }

    /**
     * Verifica se o participante foi removido pelo gerente.
     */
    public function isRemovido(): bool
    {
        return $this->status === self::STATUS_REMOVIDO;
    }
}
