<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TopAgendaLog extends Model
{
    use HasFactory;

    protected $table = 'top_agenda_logs';

    // Ações padronizadas
    public const ACAO_CRIACAO = 'criacao';
    public const ACAO_EDICAO = 'edicao';
    public const ACAO_REMARCACAO = 'remarcacao';
    public const ACAO_CANCELAMENTO = 'cancelamento';
    public const ACAO_CONVITE = 'convite';
    public const ACAO_ACEITE = 'aceite';
    public const ACAO_DECLINO = 'declino';
    public const ACAO_REMOCAO = 'remocao';
    public const ACAO_NOTIFICACAO = 'notificacao';
    public const ACAO_RECONFIRMACAO = 'reconfirmacao';
    public const ACAO_DESISTENCIA = 'desistencia';
    public const ACAO_CANCELAMENTO_AUTO = 'cancelamento_automatico';
    public const ACAO_PAGAMENTO = 'pagamento';
    public const ACAO_ESTORNO = 'estorno';

    protected $fillable = [
        'top_agenda_id',
        'user_id',
        'acao',
        'descricao',
        'dados_anteriores',
        'dados_novos',
        'notificados_count',
        'notificados_ids',
        'metadata',
    ];

    protected $casts = [
        'dados_anteriores' => 'array',
        'dados_novos' => 'array',
        'notificados_ids' => 'array',
        'metadata' => 'array',
        'notificados_count' => 'integer',
    ];

    /**
     * Agenda à qual o log pertence.
     */
    public function agenda(): BelongsTo
    {
        return $this->belongsTo(TopAgenda::class, 'top_agenda_id');
    }

    /**
     * Usuário que realizou a ação (gerente, participante ou sistema).
     */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
