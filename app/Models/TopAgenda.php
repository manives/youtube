<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class TopAgenda extends Model
{
    use HasFactory, LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->logExcept(['deleted_at', 'updated_at']);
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

    use SoftDeletes;

    protected $table = 'top_agendas';

    // Status da agenda
    public const STATUS_AGENDADA = 'agendada';
    public const STATUS_REMARCADA = 'remarcada';
    public const STATUS_CANCELADA = 'cancelada';
    public const STATUS_CONCLUIDA = 'concluida';

    protected $attributes = [
        'status' => self::STATUS_AGENDADA,
        'duracao_minutos' => 60,
        'is_public' => false,
    ];

    protected $fillable = [
        'titulo',
        'descricao',
        'data',
        'hora',
        'data_hora',
        'duracao_minutos',
        'custo_roda_creditos',
        'custo_guia_estimado',
        'status',
        'gerente_id',
        'project_id',
        'is_public',
        'local_ou_link',
        'sala_top_rodas_id',
        'limite_participantes',
        'proxima_reconfirmacao_em',
        'ultima_reconfirmacao_em',
        'reconfirmacao_rodada',
        'auto_cancel_processado_em',
        'cancelado_em',
        'motivo_cancelamento',
        'metadata',
    ];

    protected $casts = [
        'data' => 'date:Y-m-d',
        'data_hora' => 'datetime',
        'cancelado_em' => 'datetime',
        'proxima_reconfirmacao_em' => 'datetime',
        'ultima_reconfirmacao_em' => 'datetime',
        'auto_cancel_processado_em' => 'datetime',
        'is_public' => 'boolean',
        'duracao_minutos' => 'integer',
        'custo_roda_creditos' => 'integer',
        'custo_guia_estimado' => 'float',
        'limite_participantes' => 'integer',
        'reconfirmacao_rodada' => 'integer',
        'metadata' => 'array',
    ];

    protected $appends = [
        'is_futura',
        'status_label',
        'participantes_ativos_count',
        'prazo_cancelamento',
        'prazo_cancelamento_dias',
    ];

    /**
     * Garante que o título siga estritamente o padrão no momento do save no banco.
     */
    protected static function booted(): void
    {
        static::saving(function (TopAgenda $agenda) {
            if (!empty($agenda->data) && !empty($agenda->hora)) {
                $agenda->titulo = self::gerarTituloPadrao($agenda->data, $agenda->hora);

                if (empty($agenda->data_hora)) {
                    $dataIso = $agenda->data instanceof Carbon
                        ? $agenda->data->format('Y-m-d')
                        : Carbon::parse($agenda->data)->format('Y-m-d');
                    $agenda->data_hora = Carbon::parse("{$dataIso} {$agenda->hora}");
                }
            }
        });
    }

    /**
     * Gera o título padrão oficial: "Rodada de Composição - {data} - {hora}".
     */
    public static function gerarTituloPadrao($data, $hora): string
    {
        $dataFormatada = $data instanceof Carbon
            ? $data->format('d/m/Y')
            : Carbon::parse($data)->format('d/m/Y');

        $horaStr = trim((string) $hora);
        $horaFormatada = strlen($horaStr) >= 5
            ? substr($horaStr, 0, 5)
            : Carbon::parse($horaStr)->format('H:i');

        return "Rodada de Composição - {$dataFormatada} - {$horaFormatada}";
    }

    /**
     * Calcula a próxima data de reconfirmação regressiva (metade do tempo restante até a roda).
     */
    public static function calcularProximaReconfirmacao(Carbon $referencia, Carbon $dataHoraRoda): ?Carbon
    {
        $segundosRestantes = $referencia->diffInSeconds($dataHoraRoda, false);
        if ($segundosRestantes <= 7200) {
            return null;
        }

        $metadeSegundos = (int) floor($segundosRestantes / 2);
        return $referencia->copy()->addSeconds($metadeSegundos);
    }

    /**
     * Retorna a quantidade de dias configurada globalmente como prazo limite de cancelamento.
     */
    public static function obterPrazoCancelamentoDias(): int
    {
        $val = Setting::getValue('topagenda_prazo_cancelamento_dias', 2, 'topagendas');
        $dias = is_numeric($val) ? (int)$val : 2;
        return $dias > 0 ? $dias : 2;
    }

    /**
     * Accessor para retornar a quantidade de dias do prazo de cancelamento.
     */
    public function getPrazoCancelamentoDiasAttribute(): int
    {
        return self::obterPrazoCancelamentoDias();
    }

    /**
     * Retorna o prazo limite para cancelamento sem penalidade integral (baseado no parâmetro global).
     */
    public function prazoLimiteCancelamento(): ?Carbon
    {
        $dias = self::obterPrazoCancelamentoDias();
        return $this->data_hora ? $this->data_hora->copy()->subDays($dias) : null;
    }

    /**
     * Accessor ISO do prazo limite de cancelamento para o frontend.
     */
    public function getPrazoCancelamentoAttribute(): ?string
    {
        return $this->prazoLimiteCancelamento()?->toIso8601String();
    }

    /**
     * Indica se o momento atual ainda está dentro do limite de até 2 dias antes da roda.
     */
    public function estaDentroPrazoCancelamento(): bool
    {
        $limite = $this->prazoLimiteCancelamento();
        return !$limite || now()->lte($limite);
    }

    /* =========================================================================
     * RELATIONSHIPS
     * ========================================================================= */

    /**
     * Compositor Gerente da Roda.
     */
    public function gerente(): BelongsTo
    {
        return $this->belongsTo(User::class, 'gerente_id');
    }

    /**
     * Projeto do gerente vinculado (ex: "Eu + Um").
     */
    public function projeto(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
    }

    /**
     * Registros de participantes na tabela pivô.
     */
    public function participantes(): HasMany
    {
        return $this->hasMany(TopAgendaParticipante::class, 'top_agenda_id');
    }

    /**
     * Participantes ativos (não removidos e não declinados).
     */
    public function participantesAtivos(): HasMany
    {
        return $this->hasMany(TopAgendaParticipante::class, 'top_agenda_id')
            ->whereNotIn('status', [
                TopAgendaParticipante::STATUS_REMOVIDO,
                TopAgendaParticipante::STATUS_DECLINADO,
                TopAgendaParticipante::STATUS_CANCELADO,
            ]);
    }

    /**
     * Usuários vinculados através da tabela de participantes.
     */
    public function compositores(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'top_agenda_participantes', 'top_agenda_id', 'user_id')
            ->withPivot([
                'status',
                'papel',
                'convidado_por',
                'convidado_em',
                'respondido_em',
                'motivo_recusa',
                'removido_em',
                'removido_por',
                'notificado_em',
            ])
            ->withTimestamps();
    }

    /**
     * Histórico de alterações e auditoria da agenda.
     */
    public function logs(): HasMany
    {
        return $this->hasMany(TopAgendaLog::class, 'top_agenda_id')->orderBy('created_at', 'desc');
    }

    /* =========================================================================
     * SCOPES
     * ========================================================================= */

    /**
     * Vitrine pública de rodas abertas e ativas.
     */
    public function scopePublicas(Builder $query): Builder
    {
        return $query->where('is_public', true)
            ->whereIn('status', [self::STATUS_AGENDADA, self::STATUS_REMARCADA])
            ->where('data_hora', '>=', now())
            ->orderBy('data_hora', 'asc');
    }

    /**
     * Agendas futuras (agendadas ou remarcadas com data maior ou igual a agora).
     */
    public function scopeFuturas(Builder $query): Builder
    {
        return $query->whereIn('status', [self::STATUS_AGENDADA, self::STATUS_REMARCADA])
            ->where('data_hora', '>=', now())
            ->orderBy('data_hora', 'asc');
    }

    /**
     * Agendas passadas (data anterior a agora ou marcadas como concluídas).
     */
    public function scopePassadas(Builder $query): Builder
    {
        return $query->where(function ($q) {
            $q->where('data_hora', '<', now())
              ->orWhere('status', self::STATUS_CONCLUIDA);
        })
        ->where('status', '!=', self::STATUS_CANCELADA)
        ->orderBy('data_hora', 'desc');
    }

    /**
     * Agendas canceladas.
     */
    public function scopeCanceladas(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_CANCELADA)
            ->orderBy('updated_at', 'desc');
    }

    /**
     * Agendas visíveis para um determinado usuário (como gerente ou como participante).
     */
    public function scopeParaUsuario(Builder $query, int $userId): Builder
    {
        return $query->where(function ($q) use ($userId) {
            $q->where('gerente_id', $userId)
              ->orWhereHas('participantes', function ($p) use ($userId) {
                  $p->where('user_id', $userId);
              });
        });
    }

    /* =========================================================================
     * ACCESSORS & MUTATORS
     * ========================================================================= */

    public function getIsFuturaAttribute(): bool
    {
        return $this->data_hora && $this->data_hora->isFuture() && in_array($this->status, [self::STATUS_AGENDADA, self::STATUS_REMARCADA], true);
    }

    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            self::STATUS_AGENDADA => 'Agendada',
            self::STATUS_REMARCADA => 'Remarcada',
            self::STATUS_CANCELADA => 'Cancelada',
            self::STATUS_CONCLUIDA => 'Concluída',
            default => ucfirst($this->status),
        };
    }

    public function getParticipantesAtivosCountAttribute(): int
    {
        if ($this->relationLoaded('participantesAtivos')) {
            return $this->participantesAtivos->count();
        }
        return $this->participantesAtivos()->count();
    }

    /* =========================================================================
     * BUSINESS LOGIC & AUDIT
     * ========================================================================= */

    /**
     * Verifica se o usuário informado é o gerente desta roda.
     */
    public function isGerente(int $userId): bool
    {
        return (int) $this->gerente_id === $userId;
    }

    /**
     * Verifica se um usuário é considerado ATIVO nesta agenda:
     * vinculado, não removido e não tendo declinado o convite.
     */
    public function isUsuarioAtivo(int $userId): bool
    {
        if ($this->isGerente($userId)) {
            return true;
        }

        $participante = $this->participantes()
            ->where('user_id', $userId)
            ->first();

        return $participante && $participante->isAtivo();
    }

    /**
     * Regra de Cancelamento:
     * Retorna TODOS os usuários vinculados à agenda (exceto o próprio gerente que cancelou)
     * para que todos sejam notificados do cancelamento.
     */
    public function getUsuariosNotificaveisCancelamento(): Collection
    {
        return User::whereIn('id', function ($query) {
            $query->select('user_id')
                ->from('top_agenda_participantes')
                ->where('top_agenda_id', $this->id);
        })
        ->where('id', '!=', $this->gerente_id)
        ->get();
    }

    /**
     * Regra de Remarcação:
     * Retorna APENAS os usuários ATIVOS vinculados à agenda (que não foram removidos
     * e nem declinaram o convite), excluindo o gerente executor.
     */
    public function getUsuariosNotificaveisRemarcacao(): Collection
    {
        return User::whereIn('id', function ($query) {
            $query->select('user_id')
                ->from('top_agenda_participantes')
                ->where('top_agenda_id', $this->id)
                ->whereNotIn('status', [
                    TopAgendaParticipante::STATUS_REMOVIDO,
                    TopAgendaParticipante::STATUS_DECLINADO,
                    TopAgendaParticipante::STATUS_CANCELADO,
                ]);
        })
        ->where('id', '!=', $this->gerente_id)
        ->get();
    }

    /**
     * Cancela a agenda e registra log detalhado.
     */
    public function cancelar(?string $motivo = null, ?int $gerenteId = null): self
    {
        $dadosAnteriores = [
            'status' => $this->status,
            'data_hora' => $this->data_hora?->toIso8601String(),
        ];

        $this->update([
            'status' => self::STATUS_CANCELADA,
            'cancelado_em' => now(),
            'motivo_cancelamento' => $motivo,
        ]);

        $this->logs()->create([
            'user_id' => $gerenteId ?? $this->gerente_id,
            'acao' => TopAgendaLog::ACAO_CANCELAMENTO,
            'descricao' => 'Roda de composição cancelada pelo gerente: ' . ($motivo ?? 'Sem motivo informado'),
            'dados_anteriores' => $dadosAnteriores,
            'dados_novos' => [
                'status' => self::STATUS_CANCELADA,
                'motivo_cancelamento' => $motivo,
                'cancelado_em' => now()->toIso8601String(),
            ],
        ]);

        return $this;
    }

    /**
     * Remarca a agenda para uma nova data/horário e registra log com histórico.
     */
    public function remarcar(string $novaData, string $novoHorario, ?int $gerenteId = null, ?string $motivo = null): self
    {
        $novaDataHora = Carbon::parse("{$novaData} {$novoHorario}");

        $dadosAnteriores = [
            'data' => $this->data ? Carbon::parse($this->data)->format('Y-m-d') : null,
            'hora' => $this->hora,
            'data_hora' => $this->data_hora?->toIso8601String(),
            'status' => $this->status,
        ];

        $this->update([
            'data' => $novaData,
            'hora' => $novoHorario,
            'data_hora' => $novaDataHora,
            'titulo' => self::gerarTituloPadrao($novaData, $novoHorario),
            'status' => self::STATUS_REMARCADA,
            'proxima_reconfirmacao_em' => self::calcularProximaReconfirmacao(now(), $novaDataHora),
            'reconfirmacao_rodada' => 0,
            'auto_cancel_processado_em' => null,
        ]);

        $this->logs()->create([
            'user_id' => $gerenteId ?? $this->gerente_id,
            'acao' => TopAgendaLog::ACAO_REMARCACAO,
            'descricao' => 'Roda remarcada para ' . $novaDataHora->format('d/m/Y H:i') . ($motivo ? " (Motivo: {$motivo})" : ''),
            'dados_anteriores' => $dadosAnteriores,
            'dados_novos' => [
                'data' => $novaData,
                'hora' => $novoHorario,
                'data_hora' => $novaDataHora->toIso8601String(),
                'status' => self::STATUS_REMARCADA,
                'motivo' => $motivo,
            ],
        ]);

        return $this;
    }

    /**
     * Adiciona ou convida um compositor para a agenda.
     */
    public function adicionarParticipante(int $userId, ?int $convidadoPorId = null, string $papel = 'participante'): TopAgendaParticipante
    {
        $participante = $this->participantes()->updateOrCreate(
            ['user_id' => $userId],
            [
                'status' => TopAgendaParticipante::STATUS_PENDENTE,
                'papel' => $papel,
                'convidado_por' => $convidadoPorId ?? $this->gerente_id,
                'convidado_em' => now(),
                'removido_em' => null,
                'removido_por' => null,
                'motivo_recusa' => null,
            ]
        );

        $this->logs()->create([
            'user_id' => $convidadoPorId ?? $this->gerente_id,
            'acao' => TopAgendaLog::ACAO_CONVITE,
            'descricao' => "Participante (ID: {$userId}) convidado para a roda",
            'dados_novos' => [
                'user_id' => $userId,
                'papel' => $papel,
                'status' => TopAgendaParticipante::STATUS_PENDENTE,
            ],
        ]);

        return $participante;
    }

    /**
     * Remove um participante da agenda (pelo gerente).
     */
    public function removerParticipante(int $userId, ?int $removidoPorId = null, ?string $motivo = null): ?TopAgendaParticipante
    {
        $participante = $this->participantes()->where('user_id', $userId)->first();
        if (!$participante) {
            return null;
        }

        $dadosAnteriores = [
            'status' => $participante->status,
        ];

        $participante->update([
            'status' => TopAgendaParticipante::STATUS_REMOVIDO,
            'removido_em' => now(),
            'removido_por' => $removidoPorId ?? $this->gerente_id,
            'motivo_recusa' => $motivo,
        ]);

        $this->logs()->create([
            'user_id' => $removidoPorId ?? $this->gerente_id,
            'acao' => TopAgendaLog::ACAO_REMOCAO,
            'descricao' => "Participante (ID: {$userId}) removido da roda pelo gerente" . ($motivo ? ": {$motivo}" : ''),
            'dados_anteriores' => $dadosAnteriores,
            'dados_novos' => [
                'user_id' => $userId,
                'status' => TopAgendaParticipante::STATUS_REMOVIDO,
                'motivo' => $motivo,
            ],
        ]);

        return $participante;
    }

    /**
     * Registra o aceite do participante.
     */
    public function aceitarParticipacao(int $userId): ?TopAgendaParticipante
    {
        $participante = $this->participantes()->where('user_id', $userId)->first();
        if (!$participante) {
            return null;
        }

        $participante->update([
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'respondido_em' => now(),
        ]);

        $this->logs()->create([
            'user_id' => $userId,
            'acao' => TopAgendaLog::ACAO_ACEITE,
            'descricao' => "Participante (ID: {$userId}) aceitou o convite para a roda",
            'dados_novos' => [
                'status' => TopAgendaParticipante::STATUS_ATIVO,
                'respondido_em' => now()->toIso8601String(),
            ],
        ]);

        return $participante;
    }

    /**
     * Registra o declínio do convite pelo participante.
     */
    public function declinarParticipacao(int $userId, ?string $motivo = null): ?TopAgendaParticipante
    {
        $participante = $this->participantes()->where('user_id', $userId)->first();
        if (!$participante) {
            return null;
        }

        $participante->update([
            'status' => TopAgendaParticipante::STATUS_DECLINADO,
            'respondido_em' => now(),
            'motivo_recusa' => $motivo,
        ]);

        $this->logs()->create([
            'user_id' => $userId,
            'acao' => TopAgendaLog::ACAO_DECLINO,
            'descricao' => "Participante (ID: {$userId}) recusou o convite" . ($motivo ? ": {$motivo}" : ''),
            'dados_novos' => [
                'status' => TopAgendaParticipante::STATUS_DECLINADO,
                'motivo_recusa' => $motivo,
                'respondido_em' => now()->toIso8601String(),
            ],
        ]);

        return $participante;
    }
}
