<?php

namespace App\Services;

use App\Mail\TopAgendaBatchCanceledMail;
use App\Mail\TopAgendaCanceledMail;
use App\Mail\TopAgendaInvitationMail;
use App\Mail\TopAgendaReconfirmationMail;
use App\Mail\TopAgendaRescheduledMail;
use App\Mail\TopAgendaWelcomeMail;
use App\Models\Setting;
use App\Models\TopAgenda;
use App\Models\TopAgendaLog;
use App\Models\TopAgendaParticipante;
use App\Models\Transaction;
use App\Models\User;
use App\Notifications\WebPushNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class TopAgendaService
{
    /**
     * Retorna o custo estimado padrão da produção da guia musical (em créditos).
     */
    public function obterCustoGuiaPadrao(): float
    {
        $configurado = Setting::where('key', 'topagenda_custo_guia_estimado')->value('value');
        $valor = is_numeric($configurado) ? (float) $configurado : 150.00;
        return $valor > 0 ? $valor : 150.00;
    }

    /**
     * Helper central para disparar notificações simultâneas nas 3 camadas:
     * 1) Notificação interna da plataforma (PlatformNotification)
     * 2) Notificação Push (WebPushNotification)
     * 3) E-mail enfileirado (quando Mailable fornecido)
     */
    protected function dispatchThreeLayerNotification(
        User $recipient,
        string $platformType,
        string $platformTitle,
        string $platformMessage,
        string $platformActionUrl,
        array $platformButtons,
        string $pushTitle,
        string $pushBody,
        string $pushActionUrl,
        string $pushTag,
        ?\Illuminate\Mail\Mailable $mailable = null,
        ?int $senderId = null,
        ?int $agendaId = null,
        string $priority = 'high'
    ): void {
        // 1. Notificação interna na plataforma
        NotificationService::notify(
            $recipient,
            $platformType,
            $platformTitle,
            $platformMessage,
            'Colaboração',
            $priority,
            [
                'url' => $platformActionUrl,
                'buttons' => $platformButtons,
                'agenda_id' => $agendaId,
            ],
            $senderId,
            TopAgenda::class,
            $agendaId
        );

        // 2. Notificação WebPush
        try {
            $recipient->notify(new WebPushNotification(
                title: $pushTitle,
                body: $pushBody,
                url: $pushActionUrl,
                type: $platformType,
                data: ['tag' => $pushTag, 'agenda_id' => $agendaId],
                category: 'Colaboração',
                priority: $priority
            ));
        } catch (\Throwable $e) {
            Log::warning("Erro ao enviar WebPush ({$platformType}) TopAgenda #{$agendaId}: " . $e->getMessage());
        }

        // 3. E-mail
        if ($mailable && !empty($recipient->email) && filter_var($recipient->email, FILTER_VALIDATE_EMAIL)) {
            try {
                Mail::to($recipient->email)->queue($mailable);
            } catch (\Throwable $e) {
                Log::warning("Erro ao enfileirar email ({$platformType}) TopAgenda #{$agendaId}: " . $e->getMessage());
            }
        }
    }

    /**
     * Monta o texto padrão de transparência de custos e escassez.
     */
    protected function formatarResumoFinanceiroNotificacao(TopAgenda $agenda): string
    {
        $custoCreditos = (int) ($agenda->custo_roda_creditos ?? 0);
        $custoGuia = (int) ($agenda->custo_guia_estimado ?? $this->obterCustoGuiaPadrao());
        $prazo = $agenda->prazoLimiteCancelamento()?->format('d/m/Y H:i');
        $dias = TopAgenda::obterPrazoCancelamentoDias();
        $textoDias = $dias == 1 ? '1 dia antes' : "{$dias} dias antes";

        $texto = "Investimento: {$custoCreditos} créditos (custo estimado da produção da guia: {$custoGuia} créditos). O custo contempla a infraestrutura da plataforma e a produção da guia musical.";
        if ($prazo) {
            $texto .= " Vagas limitadas! Prazo até {$prazo} ({$textoDias}) para cancelar sem penalidade integral.";
        }
        return $texto;
    }

    /**
     * Cria uma nova Roda de Composição, gera o título padrão somente ao salvar,
     * configura reconfirmação regressiva e dispara notificações em 3 camadas.
     */
    public function criarAgenda(User $gerente, array $dados): TopAgenda
    {
        return DB::transaction(function () use ($gerente, $dados) {
            $agora = now();
            $dataHora = Carbon::parse("{$dados['data']} {$dados['hora']}");
            $custoGuiaEstimado = isset($dados['custo_guia_estimado']) && is_numeric($dados['custo_guia_estimado'])
                ? (float) $dados['custo_guia_estimado']
                : $this->obterCustoGuiaPadrao();
            $custoRoda = max(0, (int) ($dados['custo_roda_creditos'] ?? 0));

            // 1. Cria a agenda aplicando título padrão somente no momento do save
            $agenda = TopAgenda::create([
                'titulo' => TopAgenda::gerarTituloPadrao($dados['data'], $dados['hora']),
                'descricao' => $dados['descricao'] ?? null,
                'data' => $dados['data'],
                'hora' => $dados['hora'],
                'data_hora' => $dataHora,
                'duracao_minutos' => $dados['duracao_minutos'] ?? 60,
                'custo_roda_creditos' => $custoRoda,
                'custo_guia_estimado' => $custoGuiaEstimado,
                'status' => TopAgenda::STATUS_AGENDADA,
                'gerente_id' => $gerente->id,
                'project_id' => $dados['project_id'],
                'is_public' => (bool) ($dados['is_public'] ?? false),
                'local_ou_link' => $dados['local_ou_link'] ?? null,
                'sala_top_rodas_id' => $dados['sala_top_rodas_id'] ?? ('roda_' . uniqid()),
                'limite_participantes' => $dados['limite_participantes'] ?? null,
                'proxima_reconfirmacao_em' => TopAgenda::calcularProximaReconfirmacao($agora, $dataHora),
                'reconfirmacao_rodada' => 0,
                'metadata' => $dados['metadata'] ?? null,
            ]);

            // 2. Insere o próprio gerente como participante confirmado
            $agenda->participantes()->create([
                'user_id' => $gerente->id,
                'status' => TopAgendaParticipante::STATUS_ATIVO,
                'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
                'papel' => 'gerente',
                'convidado_por' => $gerente->id,
                'convidado_em' => $agora,
                'respondido_em' => $agora,
                'reconfirmado_em' => $agora,
                'creditos_investidos' => 0,
            ]);

            // 3. Registra log de criação
            $agenda->logs()->create([
                'user_id' => $gerente->id,
                'acao' => TopAgendaLog::ACAO_CRIACAO,
                'descricao' => "Roda de composição criada pelo gerente: {$agenda->titulo}",
                'dados_novos' => [
                    'titulo' => $agenda->titulo,
                    'data_hora' => $agenda->data_hora->toIso8601String(),
                    'custo_roda_creditos' => $agenda->custo_roda_creditos,
                    'custo_guia_estimado' => $agenda->custo_guia_estimado,
                    'project_id' => $agenda->project_id,
                    'is_public' => $agenda->is_public,
                ],
            ]);

            // 4. Adiciona participantes convidados e dispara notificações nas 3 camadas
            $convidadosIds = array_values(array_unique(array_filter(
                $dados['participantes_ids'] ?? [],
                fn($id) => (int) $id !== (int) $gerente->id
            )));

            if (!empty($convidadosIds)) {
                $this->convidarMultiplosParticipantes($agenda, $convidadosIds, $gerente);
            } else {
                // Caso criada apenas como vitrine pública sem convidados diretos, notifica o próprio gerente nas 3 camadas
                $this->enviarNotificacaoInclusao($agenda, $gerente, $gerente, false);
            }

            return $agenda->load(['gerente', 'projeto', 'participantes.usuario']);
        });
    }

    /**
     * Edita uma Roda de Composição existente, atualiza o título padrão somente ao salvar
     * e dispara notificações simultâneas nas 3 camadas sobre a atualização.
     */
    public function editarAgenda(TopAgenda $agenda, User $gerente, array $dados): TopAgenda
    {
        return DB::transaction(function () use ($agenda, $gerente, $dados) {
            $agora = now();
            $novaData = $dados['data'] ?? ($agenda->data ? Carbon::parse($agenda->data)->format('Y-m-d') : null);
            $novaHora = $dados['hora'] ?? $agenda->hora;
            $novaDataHora = Carbon::parse("{$novaData} {$novaHora}");
            $mudouHorario = !$agenda->data_hora || !$agenda->data_hora->equalTo($novaDataHora);

            $dadosAnteriores = [
                'titulo' => $agenda->titulo,
                'data' => $agenda->data ? Carbon::parse($agenda->data)->format('Y-m-d') : null,
                'hora' => $agenda->hora,
                'custo_roda_creditos' => $agenda->custo_roda_creditos,
                'custo_guia_estimado' => $agenda->custo_guia_estimado,
                'project_id' => $agenda->project_id,
                'is_public' => $agenda->is_public,
            ];

            $custoGuiaEstimado = isset($dados['custo_guia_estimado']) && is_numeric($dados['custo_guia_estimado'])
                ? (float) $dados['custo_guia_estimado']
                : (float) ($agenda->custo_guia_estimado ?? $this->obterCustoGuiaPadrao());

            $updatePayload = [
                'titulo' => TopAgenda::gerarTituloPadrao($novaData, $novaHora),
                'descricao' => array_key_exists('descricao', $dados) ? $dados['descricao'] : $agenda->descricao,
                'data' => $novaData,
                'hora' => $novaHora,
                'data_hora' => $novaDataHora,
                'duracao_minutos' => $dados['duracao_minutos'] ?? $agenda->duracao_minutos,
                'custo_roda_creditos' => array_key_exists('custo_roda_creditos', $dados)
                    ? max(0, (int) $dados['custo_roda_creditos'])
                    : (int) $agenda->custo_roda_creditos,
                'custo_guia_estimado' => $custoGuiaEstimado,
                'project_id' => $dados['project_id'] ?? $agenda->project_id,
                'is_public' => array_key_exists('is_public', $dados) ? (bool) $dados['is_public'] : $agenda->is_public,
                'local_ou_link' => array_key_exists('local_ou_link', $dados) ? $dados['local_ou_link'] : $agenda->local_ou_link,
                'limite_participantes' => array_key_exists('limite_participantes', $dados) ? $dados['limite_participantes'] : $agenda->limite_participantes,
            ];

            if ($mudouHorario) {
                $updatePayload['proxima_reconfirmacao_em'] = TopAgenda::calcularProximaReconfirmacao($agora, $novaDataHora);
                $updatePayload['reconfirmacao_rodada'] = 0;
                $updatePayload['auto_cancel_processado_em'] = null;
            } elseif (empty($agenda->proxima_reconfirmacao_em)) {
                $updatePayload['proxima_reconfirmacao_em'] = TopAgenda::calcularProximaReconfirmacao($agora, $novaDataHora);
            }

            $agenda->update($updatePayload);
            $agenda->refresh();

            // Novos convidados adicionados na edição (preservando os já convidados/ativos)
            $novosConvidadosIds = [];
            if (isset($dados['participantes_ids']) && is_array($dados['participantes_ids'])) {
                $existentesAtivosIds = $agenda->participantes()
                    ->whereIn('status', [TopAgendaParticipante::STATUS_ATIVO, TopAgendaParticipante::STATUS_PENDENTE])
                    ->pluck('user_id')
                    ->map(fn($id) => (int) $id)
                    ->toArray();

                $novosConvidadosIds = array_values(array_unique(array_filter(
                    $dados['participantes_ids'],
                    fn($id) => (int) $id !== (int) $gerente->id && !in_array((int) $id, $existentesAtivosIds, true)
                )));

                if (!empty($novosConvidadosIds)) {
                    $this->convidarMultiplosParticipantes($agenda, $novosConvidadosIds, $gerente);
                }
            }

            // Notifica nas 3 camadas todos os participantes ativos/pendentes anteriores (ou gerente se não houver outros)
            $participantesParaAtualizacao = $agenda->participantes()
                ->whereIn('status', [TopAgendaParticipante::STATUS_ATIVO, TopAgendaParticipante::STATUS_PENDENTE])
                ->where('user_id', '!=', $gerente->id)
                ->when(!empty($novosConvidadosIds), fn($q) => $q->whereNotIn('user_id', $novosConvidadosIds))
                ->with('usuario')
                ->get();

            $notificadosIds = [];
            foreach ($participantesParaAtualizacao as $part) {
                if (!$part->usuario) {
                    continue;
                }
                $notificadosIds[] = $part->usuario->id;
                $this->enviarNotificacaoInclusao($agenda, $part->usuario, $gerente, true);
            }

            if (empty($notificadosIds) && empty($novosConvidadosIds)) {
                $notificadosIds[] = $gerente->id;
                $this->enviarNotificacaoInclusao($agenda, $gerente, $gerente, true);
            }

            $agenda->logs()->create([
                'user_id' => $gerente->id,
                'acao' => TopAgendaLog::ACAO_EDICAO,
                'descricao' => "Roda atualizada pelo gerente ({$agenda->titulo})",
                'dados_anteriores' => $dadosAnteriores,
                'dados_novos' => [
                    'titulo' => $agenda->titulo,
                    'data_hora' => $agenda->data_hora?->toIso8601String(),
                    'custo_roda_creditos' => $agenda->custo_roda_creditos,
                    'custo_guia_estimado' => $agenda->custo_guia_estimado,
                ],
                'notificados_count' => count($notificadosIds) + count($novosConvidadosIds),
                'notificados_ids' => array_values(array_unique(array_merge($notificadosIds, $novosConvidadosIds))),
            ]);

            return $agenda->load(['gerente', 'projeto', 'participantes.usuario']);
        });
    }

    /**
     * Convida múltiplos compositores para uma roda de composição.
     */
    public function convidarMultiplosParticipantes(TopAgenda $agenda, array $userIds, User $gerente): void
    {
        $userIds = array_unique(array_filter($userIds, fn($id) => (int) $id !== (int) $gerente->id));
        $usuarios = User::whereIn('id', $userIds)->get();

        foreach ($usuarios as $usuario) {
            $this->adicionarParticipante($agenda, $usuario->id, $gerente);
        }
    }

    /**
     * Adiciona um participante individual e dispara notificações imediatas.
     */
    public function adicionarParticipante(TopAgenda $agenda, int $userId, User $gerente, string $papel = 'participante'): TopAgendaParticipante
    {
        $usuario = User::findOrFail($userId);

        $participante = $agenda->participantes()->updateOrCreate(
            ['user_id' => $userId],
            [
                'status' => TopAgendaParticipante::STATUS_PENDENTE,
                'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PENDENTE,
                'papel' => $papel,
                'convidado_por' => $gerente->id,
                'convidado_em' => now(),
                'respondido_em' => null,
                'removido_em' => null,
                'removido_por' => null,
                'cancelado_em' => null,
                'motivo_recusa' => null,
                'notificado_em' => now(),
            ]
        );

        $agenda->logs()->create([
            'user_id' => $gerente->id,
            'acao' => TopAgendaLog::ACAO_CONVITE,
            'descricao' => "Compositor {$usuario->name} convidado para a roda",
            'dados_novos' => [
                'user_id' => $usuario->id,
                'papel' => $papel,
                'status' => TopAgendaParticipante::STATUS_PENDENTE,
            ],
            'notificados_count' => 1,
            'notificados_ids' => [$usuario->id],
        ]);

        // Dispara notificação imediata nas 3 camadas
        $this->enviarNotificacaoInclusao($agenda, $usuario, $gerente, false);

        return $participante;
    }

    /**
     * Envia notificação de inclusão/atualização nas 3 camadas com botão "Eu quero participar",
     * custo da roda, custo estimado da guia e transparência de infraestrutura.
     */
    public function enviarNotificacaoInclusao(TopAgenda $agenda, User $convidado, User $gerente, bool $isEdition = false): void
    {
        $agenda->loadMissing(['projeto', 'gerente']);
        $gerenteNome = $gerente->nome_artistico ?: $gerente->name;
        $dataHoraTexto = $agenda->data_hora ? $agenda->data_hora->format('d/m/Y \à\s H:i') : '';
        $internalUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}&action=aceitar");
        $publicAcceptUrl = route('topagendas.convite.aceitar', ['id' => $agenda->id]);
        $resumoFinanceiro = $this->formatarResumoFinanceiroNotificacao($agenda);

        if ($isEdition) {
            $title = "🔔 Roda Atualizada: {$agenda->titulo}";
            $message = "{$gerenteNome} atualizou os dados da roda marcada para {$dataHoraTexto}. {$resumoFinanceiro}";
            $pushTitle = "TopAgendas: Roda Atualizada";
            $pushBody = "\"{$agenda->titulo}\" atualizada ({$agenda->custo_roda_creditos} cr). {$resumoFinanceiro}";
        } else {
            $title = "🎶 Convite para Roda de Composição: {$agenda->titulo}";
            $message = "{$gerenteNome} convidou você para a roda marcada para {$dataHoraTexto}. {$resumoFinanceiro}";
            $pushTitle = "TopAgendas: Convite de Composição";
            $pushBody = "{$gerenteNome} convidou você para \"{$agenda->titulo}\" em {$dataHoraTexto} ({$agenda->custo_roda_creditos} créditos). O custo contempla infraestrutura da plataforma e produção da guia.";
        }

        $this->dispatchThreeLayerNotification(
            recipient: $convidado,
            platformType: $isEdition ? 'topagenda_edicao' : 'topagenda_convite',
            platformTitle: $title,
            platformMessage: $message,
            platformActionUrl: $internalUrl,
            platformButtons: [
                ['label' => 'Eu quero participar', 'url' => $internalUrl, 'primary' => true],
                ['label' => 'Ver Detalhes', 'url' => url("/escritorio-virtual/topagendas?agenda={$agenda->id}"), 'primary' => false],
            ],
            pushTitle: $pushTitle,
            pushBody: $pushBody,
            pushActionUrl: $publicAcceptUrl,
            pushTag: $isEdition ? "topagenda-edicao-{$agenda->id}" : "topagenda-convite-{$agenda->id}",
            mailable: new TopAgendaInvitationMail(
                agenda: $agenda,
                recipient: $convidado,
                gerente: $gerente,
                acceptUrl: $publicAcceptUrl,
                isEdition: $isEdition
            ),
            senderId: $gerente->id,
            agendaId: $agenda->id,
            priority: 'high'
        );
    }

    /**
     * Remarca data/hora da agenda e notifica SOMENTE os usuários ativos (pendentes ou aceitos)
     * nas 3 camadas: notificação interna, WebPush e e-mail.
     */
    public function remarcarAgenda(TopAgenda $agenda, string $novaData, string $novaHora, User $gerente, ?string $motivo = null): TopAgenda
    {
        return DB::transaction(function () use ($agenda, $novaData, $novaHora, $gerente, $motivo) {
            $dataHoraAnterior = $agenda->data_hora ? $agenda->data_hora->format('d/m/Y H:i') : null;

            $agenda->remarcar($novaData, $novaHora, $gerente->id, $motivo);
            $agenda->refresh();

            $usuariosAtivos = $agenda->getUsuariosNotificaveisRemarcacao();
            $gerenteNome = $gerente->nome_artistico ?: $gerente->name;
            $novaDataHoraTexto = $agenda->data_hora->format('d/m/Y \à\s H:i');
            $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}");

            $notificadosIds = [];

            foreach ($usuariosAtivos as $usuario) {
                $notificadosIds[] = $usuario->id;

                $title = "🗓️ Roda Remarcada: {$agenda->titulo}";
                $message = "A roda de composição foi remarcada para {$novaDataHoraTexto} por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '');

                $this->dispatchThreeLayerNotification(
                    recipient: $usuario,
                    platformType: 'topagenda_remarcada',
                    platformTitle: $title,
                    platformMessage: $message,
                    platformActionUrl: $agendaUrl,
                    platformButtons: [
                        ['label' => 'Ver Agenda', 'url' => $agendaUrl, 'primary' => true],
                    ],
                    pushTitle: "TopAgendas: Roda Remarcada",
                    pushBody: "Nova data: {$novaDataHoraTexto} para a roda \"{$agenda->titulo}\".",
                    pushActionUrl: $agendaUrl,
                    pushTag: "topagenda-remarcada-{$agenda->id}",
                    mailable: new TopAgendaRescheduledMail(
                        agenda: $agenda,
                        recipient: $usuario,
                        gerente: $gerente,
                        motivo: $motivo
                    ),
                    senderId: $gerente->id,
                    agendaId: $agenda->id,
                    priority: 'high'
                );
            }

            $agenda->logs()->create([
                'user_id' => $gerente->id,
                'acao' => TopAgendaLog::ACAO_NOTIFICACAO,
                'descricao' => 'Notificações de remarcação enviadas para usuários ativos',
                'notificados_count' => count($notificadosIds),
                'notificados_ids' => $notificadosIds,
                'metadata' => [
                    'tipo' => 'remarcacao',
                    'camadas' => ['plataforma', 'webpush', 'email'],
                ],
            ]);

            return $agenda->fresh(['gerente', 'projeto', 'participantes.usuario']);
        });
    }

    /**
     * Cancela a agenda completa (gerente), estorna 100% dos créditos eventualmente pagos
     * e notifica TODOS os usuários vinculados nas 3 camadas.
     */
    public function cancelarAgenda(
        TopAgenda $agenda,
        User $gerente,
        ?string $motivo = null,
        bool $enviarNotificacoes = true,
        ?array &$notificacoesAcumuladas = null
    ): TopAgenda {
        return DB::transaction(function () use ($agenda, $gerente, $motivo, $enviarNotificacoes, &$notificacoesAcumuladas) {
            // Estorna 100% dos créditos de participantes que já pagaram antes de cancelar o evento
            $participantesPagos = $agenda->participantes()
                ->where('status_financeiro', TopAgendaParticipante::STATUS_FINANCEIRO_PAGO)
                ->where('creditos_investidos', '>', 0)
                ->get();

            $estornosPorUsuario = [];

            foreach ($participantesPagos as $part) {
                $userLocked = User::where('id', $part->user_id)->lockForUpdate()->first();
                if ($userLocked) {
                    $devolverNormais = (int) ($part->creditos_normais_debited ?? 0);
                    $devolverRodas = (int) ($part->creditos_rodas_debited ?? 0);
                    if ($devolverNormais + $devolverRodas === 0) {
                        $devolverNormais = (int) $part->creditos_investidos;
                    }

                    $userLocked->credits = (int) $userLocked->credits + $devolverNormais;
                    $userLocked->creditos_rodas = (int) $userLocked->creditos_rodas + $devolverRodas;
                    $userLocked->credits_updated_at = now();
                    $userLocked->save();

                    Transaction::create([
                        'user_id' => $userLocked->id,
                        'type' => 'credit',
                        'category' => 'topagenda_estorno_integral',
                        'amount' => $devolverNormais + $devolverRodas,
                        'description' => "Estorno integral por cancelamento da agenda: {$agenda->titulo}",
                        'metadata' => [
                            'agenda_id' => $agenda->id,
                            'creditos_normais_estornados' => $devolverNormais,
                            'creditos_rodas_estornados' => $devolverRodas,
                        ],
                    ]);

                    $estornosPorUsuario[$part->user_id] = (int) $part->creditos_investidos;
                }

                $part->update([
                    'status' => TopAgendaParticipante::STATUS_CANCELADO,
                    'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_ESTORNADO_INTEGRAL,
                    'creditos_retidos' => 0,
                    'creditos_estornados_rodas' => $part->creditos_investidos,
                    'cancelado_em' => now(),
                ]);
            }

            $agenda->cancelar($motivo, $gerente->id);

            $usuariosVinculados = $agenda->getUsuariosNotificaveisCancelamento();
            if ($agenda->gerente_id && (int) $agenda->gerente_id !== (int) $gerente->id) {
                $managerUser = User::find($agenda->gerente_id);
                if ($managerUser && !$usuariosVinculados->contains('id', $managerUser->id)) {
                    $usuariosVinculados->push($managerUser);
                }
            }

            $notificadosIds = [];

            foreach ($usuariosVinculados as $usuario) {
                $notificadosIds[] = $usuario->id;

                $teveEstorno = isset($estornosPorUsuario[$usuario->id]) && $estornosPorUsuario[$usuario->id] > 0;
                $creditosEstornados = $teveEstorno ? (int) $estornosPorUsuario[$usuario->id] : 0;

                if ($enviarNotificacoes) {
                    $this->enviarNotificacaoCancelamentoIndividual(
                        agenda: $agenda,
                        usuario: $usuario,
                        gerente: $gerente,
                        motivo: $motivo,
                        teveEstorno: $teveEstorno,
                        creditosEstornados: $creditosEstornados
                    );
                } elseif (is_array($notificacoesAcumuladas)) {
                    if (!isset($notificacoesAcumuladas[$usuario->id])) {
                        $notificacoesAcumuladas[$usuario->id] = [
                            'usuario' => $usuario,
                            'agendas' => [],
                            'total_estorno' => 0,
                        ];
                    }
                    $notificacoesAcumuladas[$usuario->id]['agendas'][] = [
                        'agenda' => $agenda,
                        'teveEstorno' => $teveEstorno,
                        'creditosEstornados' => $creditosEstornados,
                    ];
                    $notificacoesAcumuladas[$usuario->id]['total_estorno'] += $creditosEstornados;
                }
            }

            $agenda->logs()->create([
                'user_id' => $gerente->id,
                'acao' => TopAgendaLog::ACAO_NOTIFICACAO,
                'descricao' => $enviarNotificacoes 
                    ? 'Notificações de cancelamento enviadas para todos os usuários vinculados'
                    : 'Cancelamento em lote registrado; notificações agrupadas consolidadas',
                'notificados_count' => count($notificadosIds),
                'notificados_ids' => $notificadosIds,
                'metadata' => [
                    'tipo' => 'cancelamento',
                    'modo' => $enviarNotificacoes ? 'individual' : 'lote',
                    'camadas' => ['plataforma', 'webpush', 'email'],
                ],
            ]);

            return $agenda->fresh(['gerente', 'projeto', 'participantes.usuario']);
        });
    }

    /**
     * Envia notificação das 3 camadas para cancelamento de uma única agenda.
     */
    public function enviarNotificacaoCancelamentoIndividual(
        TopAgenda $agenda,
        User $usuario,
        User $gerente,
        ?string $motivo = null,
        bool $teveEstorno = false,
        int $creditosEstornados = 0
    ): void {
        $gerenteNome = $gerente->nome_artistico ?: $gerente->name;
        $agendaUrl = url('/escritorio-virtual/topagendas?tab=canceladas');

        if ($teveEstorno) {
            $title = "❌ Roda Cancelada: {$agenda->titulo} (Créditos Devolvidos)";
            $message = "A sessão de composição \"{$agenda->titulo}\" foi cancelada por {$gerenteNome}. Sua presença estava confirmada e o valor de {$creditosEstornados} crédito(s) foi estornado integralmente para sua conta." . ($motivo ? " Motivo: {$motivo}" : '');
            $pushTitle = "TopAgendas: Roda Cancelada e Créditos Devolvidos";
            $pushBody = "A roda \"{$agenda->titulo}\" foi cancelada por {$gerenteNome}. {$creditosEstornados} crédito(s) foram devolvidos à sua conta.";
        } else {
            $title = "❌ Roda Futura Cancelada: {$agenda->titulo}";
            $message = "Informamos que a agenda futura \"{$agenda->titulo}\" foi cancelada por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '');
            $pushTitle = "TopAgendas: Agenda Futura Cancelada";
            $pushBody = "A agenda futura \"{$agenda->titulo}\" foi cancelada por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '');
        }

        $this->dispatchThreeLayerNotification(
            recipient: $usuario,
            platformType: 'topagenda_cancelada',
            platformTitle: $title,
            platformMessage: $message,
            platformActionUrl: $agendaUrl,
            platformButtons: [
                ['label' => 'Ver Agendas Canceladas', 'url' => $agendaUrl, 'primary' => false],
            ],
            pushTitle: $pushTitle,
            pushBody: $pushBody,
            pushActionUrl: $agendaUrl,
            pushTag: "topagenda-cancelada-{$agenda->id}",
            mailable: new TopAgendaCanceledMail(
                agenda: $agenda,
                recipient: $usuario,
                gerente: $gerente,
                motivo: $motivo,
                teveEstorno: $teveEstorno,
                creditosEstornados: $creditosEstornados
            ),
            senderId: $gerente->id,
            agendaId: $agenda->id,
            priority: 'high'
        );
    }

    /**
     * Envia notificação das 3 camadas agrupada para cancelamento de múltiplas agendas (apenas 1 único e-mail).
     */
    public function enviarNotificacaoCancelamentoLote(
        array $agendasInfo,
        User $usuario,
        User $gerente,
        ?string $motivo = null,
        int $totalCreditosEstornados = 0,
        bool $teveEstorno = false
    ): void {
        $gerenteNome = $gerente->nome_artistico ?: $gerente->name;
        $agendaUrl = url('/escritorio-virtual/topagendas?tab=canceladas');
        $totalSessoes = count($agendasInfo);

        if ($teveEstorno && $totalCreditosEstornados > 0) {
            $title = "❌ {$totalSessoes} Rodas Canceladas (Créditos Devolvidos)";
            $message = "Informamos que {$totalSessoes} sessões de composição gerenciadas por {$gerenteNome} foram canceladas. Suas inscrições confirmadas foram estornadas integralmente ({$totalCreditosEstornados} créditos devolvidos)." . ($motivo ? " Motivo: {$motivo}" : '');
            $pushTitle = "TopAgendas: {$totalSessoes} Rodas Canceladas";
            $pushBody = "{$totalSessoes} sessões foram canceladas por {$gerenteNome}. {$totalCreditosEstornados} crédito(s) foram devolvidos à sua conta.";
        } else {
            $title = "❌ {$totalSessoes} Rodas de Composição Canceladas";
            $message = "Informamos que {$totalSessoes} sessões futuras de composição gerenciadas por {$gerenteNome} foram canceladas." . ($motivo ? " Motivo: {$motivo}" : '');
            $pushTitle = "TopAgendas: {$totalSessoes} Rodas Canceladas";
            $pushBody = "{$totalSessoes} sessões futuras foram canceladas por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '');
        }

        $primeiraAgendaId = $agendasInfo[0]['agenda']->id ?? null;

        $this->dispatchThreeLayerNotification(
            recipient: $usuario,
            platformType: 'topagenda_cancelada_lote',
            platformTitle: $title,
            platformMessage: $message,
            platformActionUrl: $agendaUrl,
            platformButtons: [
                ['label' => 'Ver Agendas Canceladas', 'url' => $agendaUrl, 'primary' => false],
            ],
            pushTitle: $pushTitle,
            pushBody: $pushBody,
            pushActionUrl: $agendaUrl,
            pushTag: "topagenda-canceladas-lote-{$usuario->id}-" . time(),
            mailable: new TopAgendaBatchCanceledMail(
                agendasInfo: $agendasInfo,
                recipient: $usuario,
                gerente: $gerente,
                motivo: $motivo,
                totalCreditosEstornados: $totalCreditosEstornados,
                teveEstorno: $teveEstorno
            ),
            senderId: $gerente->id,
            agendaId: $primeiraAgendaId,
            priority: 'high'
        );
    }

    /**
     * Cancela múltiplas agendas em lote (Gerente ou Admin),
     * estorna 100% dos créditos de participantes confirmados e agrupa os cancelamentos
     * em apenas um único e-mail por participante.
     */
    public function cancelarLoteAgendas(array $agendaIds, User $gerente, ?string $motivo = null): array
    {
        $agendaIds = array_values(array_unique(array_filter(array_map('intval', $agendaIds))));

        $resultados = [
            'total_selecionadas' => count($agendaIds),
            'total_canceladas' => 0,
            'total_estornos' => 0,
            'total_creditos_estornados' => 0,
            'agendas_canceladas' => [],
            'erros' => [],
        ];

        $agendas = TopAgenda::whereIn('id', $agendaIds)
            ->where('status', '!=', TopAgenda::STATUS_CANCELADA)
            ->get();

        if ($agendas->isEmpty()) {
            return $resultados;
        }

        // Se apenas 1 agenda selecionada, cancela com envio individual padrão
        if ($agendas->count() === 1) {
            $agenda = $agendas->first();
            $isGerente = (int) $agenda->gerente_id === (int) $gerente->id;
            $isAdmin = $gerente->hasRole('admin') || $gerente->hasRole('super-admin');

            if (!$isGerente && !$isAdmin) {
                $resultados['erros'][] = "Sem permissão para cancelar a agenda #{$agenda->id} ({$agenda->titulo}).";
                return $resultados;
            }

            $participantesPagos = $agenda->participantes()
                ->where('status_financeiro', TopAgendaParticipante::STATUS_FINANCEIRO_PAGO)
                ->where('creditos_investidos', '>', 0)
                ->get();

            $creditosDestaAgenda = (int) $participantesPagos->sum('creditos_investidos');
            $participantesDestaAgenda = $participantesPagos->count();

            $this->cancelarAgenda($agenda, $gerente, $motivo, true);

            $resultados['total_canceladas']++;
            $resultados['total_estornos'] += $participantesDestaAgenda;
            $resultados['total_creditos_estornados'] += $creditosDestaAgenda;
            $resultados['agendas_canceladas'][] = $agenda->id;

            return $resultados;
        }

        // Mais de 1 agenda: cancela em lote agrupando notificações em apenas 1 único e-mail por participante
        $notificacoesAcumuladas = [];

        foreach ($agendas as $agenda) {
            $isGerente = (int) $agenda->gerente_id === (int) $gerente->id;
            $isAdmin = $gerente->hasRole('admin') || $gerente->hasRole('super-admin');

            if (!$isGerente && !$isAdmin) {
                $resultados['erros'][] = "Sem permissão para cancelar a agenda #{$agenda->id} ({$agenda->titulo}).";
                continue;
            }

            $participantesPagos = $agenda->participantes()
                ->where('status_financeiro', TopAgendaParticipante::STATUS_FINANCEIRO_PAGO)
                ->where('creditos_investidos', '>', 0)
                ->get();

            $creditosDestaAgenda = (int) $participantesPagos->sum('creditos_investidos');
            $participantesDestaAgenda = $participantesPagos->count();

            $this->cancelarAgenda($agenda, $gerente, $motivo, false, $notificacoesAcumuladas);

            $resultados['total_canceladas']++;
            $resultados['total_estornos'] += $participantesDestaAgenda;
            $resultados['total_creditos_estornados'] += $creditosDestaAgenda;
            $resultados['agendas_canceladas'][] = $agenda->id;
        }

        // Dispara APENAS UM ÚNICO E-MAIL agrupado por participante
        foreach ($notificacoesAcumuladas as $usuarioId => $dados) {
            $usuario = $dados['usuario'];
            $agendasDoUsuario = $dados['agendas'];
            $totalEstornoUsuario = (int) $dados['total_estorno'];
            $teveEstornoGeral = $totalEstornoUsuario > 0;
            $qtdAgendas = count($agendasDoUsuario);

            if ($qtdAgendas === 1) {
                $item = $agendasDoUsuario[0];
                $this->enviarNotificacaoCancelamentoIndividual(
                    agenda: $item['agenda'],
                    usuario: $usuario,
                    gerente: $gerente,
                    motivo: $motivo,
                    teveEstorno: $item['teveEstorno'],
                    creditosEstornados: $item['creditosEstornados']
                );
            } else {
                $this->enviarNotificacaoCancelamentoLote(
                    agendasInfo: $agendasDoUsuario,
                    usuario: $usuario,
                    gerente: $gerente,
                    motivo: $motivo,
                    totalCreditosEstornados: $totalEstornoUsuario,
                    teveEstorno: $teveEstornoGeral
                );
            }
        }

        return $resultados;
    }

    /**
     * Remove um participante da agenda e envia notificação de remoção.
     * Opcionalmente remove o participante de todas as agendas futuras gerenciadas pelo facilitador.
     */
    public function removerParticipante(
        TopAgenda $agenda,
        int $userId,
        User $gerente,
        ?string $motivo = null,
        bool $removerFuturas = false
    ): ?TopAgendaParticipante {
        return DB::transaction(function () use ($agenda, $userId, $gerente, $motivo, $removerFuturas) {
            $participante = $agenda->removerParticipante($userId, $gerente->id, $motivo);
            $this->estornarCreditosSePago($participante);

            $futurasRemovidasCount = 0;

            if ($removerFuturas) {
                $dataCorte = $agenda->data_hora && $agenda->data_hora->isFuture()
                    ? $agenda->data_hora
                    : now();

                $futurasAgendas = TopAgenda::futuras()
                    ->where('id', '!=', $agenda->id)
                    ->where('gerente_id', $agenda->gerente_id)
                    ->where('project_id', $agenda->project_id)
                    ->where('data_hora', '>=', $dataCorte)
                    ->get();

                foreach ($futurasAgendas as $futura) {
                    $partFutura = $futura->participantes()
                        ->where('user_id', $userId)
                        ->whereNotIn('status', [
                            TopAgendaParticipante::STATUS_REMOVIDO,
                            TopAgendaParticipante::STATUS_CANCELADO,
                            TopAgendaParticipante::STATUS_DECLINADO,
                        ])
                        ->first();

                    if ($partFutura) {
                        $futura->removerParticipante($userId, $gerente->id, $motivo);
                        $this->estornarCreditosSePago($partFutura);
                        $futurasRemovidasCount++;
                    }
                }
            }

            if ($participante) {
                $participante->futuras_removidas_count = $futurasRemovidasCount;
            }

            if ($participante && $participante->usuario) {
                $usuario = $participante->usuario;
                $gerenteNome = $gerente->nome_artistico ?: $gerente->name;
                $agendaUrl = url('/escritorio-virtual/topagendas?tab=removidas');

                $tituloNotif = $futurasRemovidasCount > 0
                    ? "Participação Removida: {$agenda->titulo} e agendas futuras"
                    : "Participação Removida: {$agenda->titulo}";

                $msgNotif = $futurasRemovidasCount > 0
                    ? "Você foi removido desta e de mais {$futurasRemovidasCount} agenda(s) futura(s) por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '')
                    : "Você foi removido da roda de composição por {$gerenteNome}." . ($motivo ? " Motivo: {$motivo}" : '');

                NotificationService::notify(
                    $usuario,
                    'topagenda_removido',
                    $tituloNotif,
                    $msgNotif,
                    'Colaboração',
                    'medium',
                    ['url' => $agendaUrl],
                    $gerente->id,
                    TopAgenda::class,
                    $agenda->id
                );
            }

            return $participante;
        });
    }

    /**
     * Estorna integralmente os créditos caso o participante removido já estivesse confirmado e pago.
     */
    protected function estornarCreditosSePago(?TopAgendaParticipante $participante): void
    {
        if (!$participante) {
            return;
        }

        if (
            $participante->status_financeiro === TopAgendaParticipante::STATUS_FINANCEIRO_PAGO
            && (int) $participante->creditos_investidos > 0
        ) {
            $user = User::lockForUpdate()->find($participante->user_id);
            if ($user) {
                $devolverNormais = (int) $participante->creditos_normais_debited;
                $devolverRodas = (int) $participante->creditos_rodas_debited;

                if ($devolverNormais > 0) {
                    $user->increment('credits', $devolverNormais);
                }
                if ($devolverRodas > 0) {
                    $user->increment('creditos_rodas', $devolverRodas);
                }
            }

            $participante->update([
                'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_ESTORNADO_INTEGRAL,
                'creditos_retidos' => 0,
                'creditos_estornados_rodas' => $participante->creditos_investidos,
                'cancelado_em' => now(),
            ]);
        }
    }

    /**
     * Aceita participação com validação de saldo, débito atômico de créditos
     * (priorizando créditos exclusivos de rodas, depois créditos regulares)
     * e retorno estruturado caso falte saldo para abrir o checkout.
     */
    public function aceitarParticipacao(TopAgenda $agenda, User $usuario): array
    {
        if (in_array($agenda->status, [TopAgenda::STATUS_CANCELADA, TopAgenda::STATUS_CONCLUIDA], true)) {
            return [
                'success' => false,
                'insufficient_credits' => false,
                'participante' => null,
                'required' => (int) ($agenda->custo_roda_creditos ?? 0),
                'available' => $usuario->saldo_rodas_total,
                'missing' => 0,
                'message' => 'Esta roda de composição não está mais aberta para confirmação.',
            ];
        }

        return DB::transaction(function () use ($agenda, $usuario) {
            $participante = $agenda->participantes()->where('user_id', $usuario->id)->lockForUpdate()->first();

            // 1. Facilitador que abriu a roda de composição: já faz parte da roda como facilitador e é isento de qualquer taxa. Não pode se auto adicionar via checkout.
            if ($agenda->isGerente($usuario->id) || ($participante && $participante->papel === 'gerente')) {
                return [
                    'success' => false,
                    'insufficient_credits' => false,
                    'is_gerente' => true,
                    'is_exempt' => true,
                    'already_participant' => true,
                    'already_enrolled' => true,
                    'participante' => $participante,
                    'required' => 0,
                    'available' => $usuario->saldo_rodas_total,
                    'missing' => 0,
                    'message' => 'Você é o facilitador que abriu esta roda de composição e já faz parte dela com isenção total de taxas. Não é necessário se auto adicionar via checkout.',
                ];
            }

            // 2. O mesmo usuário não pode se inscrever mais de uma vez, a não ser que tenha cancelado previamente
            if ($participante && $participante->status === TopAgendaParticipante::STATUS_ATIVO) {
                return [
                    'success' => false,
                    'already_enrolled' => true,
                    'insufficient_credits' => false,
                    'participante' => $participante,
                    'required' => (int) ($agenda->custo_roda_creditos ?? 0),
                    'available' => $usuario->saldo_rodas_total,
                    'missing' => 0,
                    'message' => 'Você já está inscrito nesta roda de composição. Para nova inscrição, é necessário cancelar a participação atual.',
                ];
            }

            if (!$participante) {
                if (!$agenda->is_public) {
                    return [
                        'success' => false,
                        'insufficient_credits' => false,
                        'participante' => null,
                        'required' => (int) ($agenda->custo_roda_creditos ?? 0),
                        'available' => $usuario->saldo_rodas_total,
                        'missing' => 0,
                        'message' => 'Você não foi convidado para esta agenda.',
                    ];
                }

                $participante = $agenda->participantes()->create([
                    'user_id' => $usuario->id,
                    'status' => TopAgendaParticipante::STATUS_PENDENTE,
                    'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PENDENTE,
                    'papel' => 'participante',
                    'convidado_por' => $agenda->gerente_id,
                    'convidado_em' => now(),
                ]);
            }

            // Regra de Isenção: Administradores e gerentes são isentos de qualquer taxa
            $isAdmin = (method_exists($usuario, 'hasRole') && ($usuario->hasRole('admin') || $usuario->hasRole('super-admin'))) || ($usuario->is_admin ?? false);
            $isExempt = $agenda->isGerente($usuario->id) || $isAdmin;
            $custo = $isExempt ? 0 : max(0, (int) ($agenda->custo_roda_creditos ?? 0));
            $lockedUser = User::where('id', $usuario->id)->lockForUpdate()->first();
            $saldoRodas = max(0, (int) ($lockedUser->creditos_rodas ?? 0));
            $saldoNormal = max(0, (int) ($lockedUser->credits ?? 0));
            $saldoTotal = $saldoRodas + $saldoNormal;

            if ($custo > 0 && $saldoTotal < $custo) {
                return [
                    'success' => false,
                    'insufficient_credits' => true,
                    'participante' => $participante,
                    'required' => $custo,
                    'available' => $saldoTotal,
                    'missing' => $custo - $saldoTotal,
                    'creditos_rodas_debited' => 0,
                    'creditos_normais_debited' => 0,
                    'message' => "Saldo insuficiente. Necessário {$custo} créditos (faltam " . ($custo - $saldoTotal) . ").",
                ];
            }

            $usarRodas = $custo > 0 ? min($custo, $saldoRodas) : 0;
            $usarNormais = $custo > 0 ? ($custo - $usarRodas) : 0;

            if ($custo > 0) {
                $lockedUser->creditos_rodas = $saldoRodas - $usarRodas;
                $lockedUser->credits = $saldoNormal - $usarNormais;
                $lockedUser->credits_updated_at = now();
                $lockedUser->save();

                Transaction::create([
                    'user_id' => $lockedUser->id,
                    'type' => 'debit',
                    'category' => 'topagenda_participacao',
                    'amount' => $custo,
                    'description' => "Inscrição na roda: {$agenda->titulo}",
                    'metadata' => [
                        'agenda_id' => $agenda->id,
                        'creditos_rodas_debited' => $usarRodas,
                        'creditos_normais_debited' => $usarNormais,
                        'custo_guia_estimado' => $agenda->custo_guia_estimado,
                    ],
                ]);
            }

            $participante->update([
                'status' => TopAgendaParticipante::STATUS_ATIVO,
                'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
                'creditos_investidos' => $custo,
                'creditos_rodas_debited' => $usarRodas,
                'creditos_normais_debited' => $usarNormais,
                'creditos_retidos' => 0,
                'creditos_estornados_rodas' => 0,
                'pago_em' => now(),
                'respondido_em' => now(),
                'reconfirmado_em' => now(),
                'cancelado_em' => null,
                'motivo_recusa' => null,
            ]);

            $descricaoLog = $isExempt
                ? "Participante {$usuario->name} confirmou presença com isenção total de taxas (Administrador)."
                : "Participante {$usuario->name} confirmou presença com débito de {$custo} créditos ({$usarRodas} de rodas + {$usarNormais} normais).";

            $agenda->logs()->create([
                'user_id' => $usuario->id,
                'acao' => TopAgendaLog::ACAO_PAGAMENTO,
                'descricao' => $descricaoLog,
                'dados_novos' => [
                    'status' => TopAgendaParticipante::STATUS_ATIVO,
                    'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
                    'creditos_investidos' => $custo,
                    'creditos_rodas_debited' => $usarRodas,
                    'creditos_normais_debited' => $usarNormais,
                    'is_exempt' => $isExempt,
                ],
            ]);

            if ($agenda->gerente && (int) $agenda->gerente_id !== (int) $usuario->id) {
                $userName = $usuario->nome_artistico ?: $usuario->name;
                $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}");

                NotificationService::notify(
                    $agenda->gerente,
                    'topagenda_aceite',
                    "✅ Convite Aceito: {$userName}",
                    "{$userName} confirmou presença na roda \"{$agenda->titulo}\" ({$custo} créditos).",
                    'Colaboração',
                    'medium',
                    ['url' => $agendaUrl],
                    $usuario->id,
                    TopAgenda::class,
                    $agenda->id
                );
            }

            // Notifica o participante e envia o e-mail de boas-vindas com todas as informações da roda
            $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}");
            NotificationService::notify(
                $usuario,
                'topagenda_boas_vindas',
                "🎉 Inscrição Confirmada: {$agenda->titulo}",
                "Sua vaga na roda de composição foi confirmada! Débito de {$custo} créditos efetuado.",
                'Colaboração',
                'high',
                ['url' => $agendaUrl],
                $agenda->gerente_id,
                TopAgenda::class,
                $agenda->id
            );

            if (!empty($usuario->email) && filter_var($usuario->email, FILTER_VALIDATE_EMAIL)) {
                try {
                    $agenda->loadMissing(['projeto', 'gerente']);
                    Mail::to($usuario->email)->queue(new TopAgendaWelcomeMail(
                        agenda: $agenda,
                        recipient: $usuario,
                        custoInvestido: $custo,
                        usarRodas: $usarRodas,
                        usarNormais: $usarNormais
                    ));
                } catch (\Throwable $e) {
                    Log::warning("Erro ao enfileirar email de boas-vindas TopAgenda #{$agenda->id} para {$usuario->email}: " . $e->getMessage());
                }
            }

            $lockedUser->refresh();

            return [
                'success' => true,
                'insufficient_credits' => false,
                'participante' => $participante->fresh(),
                'required' => $custo,
                'available' => (int) $lockedUser->saldo_rodas_total,
                'saldo_rodas_total' => (int) $lockedUser->saldo_rodas_total,
                'credits' => (int) $lockedUser->credits,
                'creditos_rodas' => (int) $lockedUser->creditos_rodas,
                'missing' => 0,
                'creditos_rodas_debited' => $usarRodas,
                'creditos_normais_debited' => $usarNormais,
                'message' => $custo > 0
                    ? "Presença confirmada! Foram debitados {$custo} créditos."
                    : 'Presença confirmada com sucesso na roda de composição!',
            ];
        });
    }

    /**
     * Participante recusa/declina convite e notifica o gerente.
     */
    public function declinarParticipacao(TopAgenda $agenda, User $usuario, ?string $motivo = null): ?TopAgendaParticipante
    {
        $participante = $agenda->declinarParticipacao($usuario->id, $motivo);

        if ($participante && $agenda->gerente) {
            $userName = $usuario->nome_artistico ?: $usuario->name;
            $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}");

            NotificationService::notify(
                $agenda->gerente,
                'topagenda_declino',
                "Recusa de Convite: {$userName}",
                "{$userName} recusou o convite para a roda \"{$agenda->titulo}\"." . ($motivo ? " Motivo: {$motivo}" : ''),
                'Colaboração',
                'medium',
                ['url' => $agendaUrl],
                $usuario->id,
                TopAgenda::class,
                $agenda->id
            );
        }

        return $participante;
    }

    /**
     * Executa cancelamento de participação (manual pelo usuário ou automático por prazo)
     * aplicando a regra de 2 dias de antecedência e retenção de 50% / estorno de 50% para creditos_rodas.
     */
    public function cancelarParticipacaoComRegra(
        TopAgenda $agenda,
        TopAgendaParticipante $participante,
        bool $automatico = false,
        ?string $motivo = null,
        ?Carbon $referenciaTempo = null
    ): array {
        $agora = $referenciaTempo ?: now();

        if ($participante->papel === 'gerente') {
            return [
                'success' => false,
                'message' => 'O gerente da roda deve utilizar a opção de cancelar ou remarcar a agenda.',
            ];
        }

        if (in_array($participante->status, [TopAgendaParticipante::STATUS_CANCELADO, TopAgendaParticipante::STATUS_DECLINADO, TopAgendaParticipante::STATUS_REMOVIDO], true)) {
            return [
                'success' => false,
                'message' => 'Esta participação já foi encerrada anteriormente.',
            ];
        }

        return DB::transaction(function () use ($agenda, $participante, $automatico, $motivo, $agora) {
            $partLocked = TopAgendaParticipante::where('id', $participante->id)->lockForUpdate()->firstOrFail();
            $userLocked = User::where('id', $partLocked->user_id)->lockForUpdate()->first();

            $investido = max(0, (int) ($partLocked->creditos_investidos ?? 0));
            $limite = $agenda->prazoLimiteCancelamento();
            $dentroPrazoParcial = !$limite || $agora->lte($limite);
            $dias = TopAgenda::obterPrazoCancelamentoDias();
            $textoDias = $dias == 1 ? '1 dia antes' : "{$dias} dias antes";

            $estornoRodas = 0;
            $retido = 0;
            $statusFinanceiro = $partLocked->status_financeiro;

            if ($investido > 0) {
                if ($automatico || $dentroPrazoParcial) {
                    // Regra oficial: 50% retidos/perdidos, 50% creditados exclusivamente em creditos_rodas
                    $estornoRodas = (int) floor($investido / 2);
                    $retido = $investido - $estornoRodas;
                    $statusFinanceiro = TopAgendaParticipante::STATUS_FINANCEIRO_ESTORNADO_PARCIAL;

                    if ($userLocked && $estornoRodas > 0) {
                        $userLocked->creditos_rodas = (int) ($userLocked->creditos_rodas ?? 0) + $estornoRodas;
                        $userLocked->credits_updated_at = $agora;
                        $userLocked->save();

                        Transaction::create([
                            'user_id' => $userLocked->id,
                            'type' => 'credit',
                            'category' => 'topagenda_estorno_rodas',
                            'amount' => $estornoRodas,
                            'description' => ($automatico ? 'Estorno parcial (cancelamento automático): ' : 'Estorno parcial (desistência): ') . $agenda->titulo,
                            'metadata' => [
                                'agenda_id' => $agenda->id,
                                'exclusivo_rodas' => true,
                                'creditos_investidos' => $investido,
                                'creditos_retidos' => $retido,
                                'automatico' => $automatico,
                            ],
                        ]);
                    }
                } else {
                    // Desistência manual após o limite de antecedência da roda -> penalidade integral (100%)
                    $estornoRodas = 0;
                    $retido = $investido;
                    $statusFinanceiro = TopAgendaParticipante::STATUS_FINANCEIRO_CANCELADO_PRAZO;
                }
            } else {
                $statusFinanceiro = $automatico
                    ? TopAgendaParticipante::STATUS_FINANCEIRO_CANCELADO_PRAZO
                    : TopAgendaParticipante::STATUS_FINANCEIRO_PENDENTE;
            }

            $motivoFinal = $motivo ?: ($automatico
                ? "Cancelamento automático por expiração do prazo limite de {$textoDias} da roda."
                : 'Desistência solicitada pelo participante.');

            $partLocked->update([
                'status' => TopAgendaParticipante::STATUS_CANCELADO,
                'status_financeiro' => $statusFinanceiro,
                'creditos_retidos' => $retido,
                'creditos_estornados_rodas' => $estornoRodas,
                'cancelado_em' => $agora,
                'motivo_recusa' => $motivoFinal,
            ]);

            $agenda->logs()->create([
                'user_id' => $automatico ? null : $partLocked->user_id,
                'acao' => $automatico ? TopAgendaLog::ACAO_CANCELAMENTO_AUTO : TopAgendaLog::ACAO_DESISTENCIA,
                'descricao' => $motivoFinal . ($investido > 0 ? " (Investidos: {$investido}, Retidos: {$retido}, Estorno para Rodas: {$estornoRodas})" : ''),
                'dados_novos' => [
                    'user_id' => $partLocked->user_id,
                    'status' => TopAgendaParticipante::STATUS_CANCELADO,
                    'status_financeiro' => $statusFinanceiro,
                    'creditos_investidos' => $investido,
                    'creditos_retidos' => $retido,
                    'creditos_estornados_rodas' => $estornoRodas,
                    'automatico' => $automatico,
                ],
            ]);

            // Notificações
            if ($userLocked) {
                $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$agenda->id}");
                $msgPart = $automatico
                    ? "Sua inscrição na roda \"{$agenda->titulo}\" foi cancelada automaticamente por falta de confirmação até {$textoDias} da data."
                    : "Sua participação na roda \"{$agenda->titulo}\" foi cancelada.";

                if ($investido > 0) {
                    if ($estornoRodas > 0) {
                        $msgPart .= " Foram retidos {$retido} créditos e {$estornoRodas} créditos retornaram como saldo exclusivo para futuras Rodas de Composição.";
                    } else {
                        $msgPart .= " Como o cancelamento ocorreu após o limite de {$textoDias} da roda, houve retenção integral de {$retido} créditos.";
                    }
                }

                NotificationService::notify(
                    $userLocked,
                    $automatico ? 'topagenda_cancelado_auto' : 'topagenda_desistencia',
                    $automatico ? "⏳ Inscrição Cancelada por Prazo: {$agenda->titulo}" : "Participação Cancelada: {$agenda->titulo}",
                    $msgPart,
                    'Colaboração',
                    'high',
                    ['url' => $agendaUrl, 'agenda_id' => $agenda->id],
                    null,
                    TopAgenda::class,
                    $agenda->id
                );

                try {
                    $userLocked->notify(new WebPushNotification(
                        title: $automatico ? "TopAgendas: Cancelamento por Prazo" : "TopAgendas: Participação Cancelada",
                        body: $msgPart,
                        url: $agendaUrl,
                        type: $automatico ? 'topagenda_cancelado_auto' : 'topagenda_desistencia',
                        data: ['tag' => "topagenda-part-cancel-{$agenda->id}", 'agenda_id' => $agenda->id],
                        category: 'Colaboração',
                        priority: 'high'
                    ));
                } catch (\Throwable $e) {
                    Log::warning("Erro ao enviar WebPush de cancelamento de participação TopAgenda #{$agenda->id}: " . $e->getMessage());
                }
            }

            if ($agenda->gerente && (!$userLocked || (int) $agenda->gerente_id !== (int) $userLocked->id)) {
                $nomePart = $userLocked?->nome_artistico ?: ($userLocked?->name ?? 'Participante');
                NotificationService::notify(
                    $agenda->gerente,
                    'topagenda_desistencia_gerente',
                    $automatico ? "⏳ Cancelamento Automático: {$nomePart}" : "Desistência na Roda: {$nomePart}",
                    "{$nomePart} teve a participação encerrada na roda \"{$agenda->titulo}\" (" . ($automatico ? 'prazo expirado' : 'cancelamento manual') . ").",
                    'Colaboração',
                    'medium',
                    ['url' => url("/escritorio-virtual/topagendas?agenda={$agenda->id}")],
                    $userLocked?->id,
                    TopAgenda::class,
                    $agenda->id
                );
            }

            return [
                'success' => true,
                'participante' => $partLocked->fresh(),
                'creditos_investidos' => $investido,
                'creditos_retidos' => $retido,
                'creditos_estornados_rodas' => $estornoRodas,
                'status_financeiro' => $statusFinanceiro,
                'message' => $investido > 0
                    ? ($estornoRodas > 0
                        ? "Participação cancelada. {$estornoRodas} créditos foram devolvidos exclusivamente para uso em futuras rodas (e {$retido} retidos)."
                        : "Participação cancelada após o prazo de {$textoDias}. {$retido} créditos foram retidos integralmente.")
                    : 'Participação cancelada com sucesso.',
            ];
        });
    }

    /**
     * Processa reconfirmação manual via link do e-mail ou plataforma.
     */
    public function reconfirmarParticipacao(TopAgenda $agenda, User $usuario): array
    {
        $participante = $agenda->participantes()->where('user_id', $usuario->id)->first();
        if (!$participante) {
            return [
                'success' => false,
                'needs_acceptance' => true,
                'message' => 'Participação não encontrada.',
            ];
        }

        if ($participante->status === TopAgendaParticipante::STATUS_PENDENTE) {
            return [
                'success' => false,
                'needs_acceptance' => true,
                'message' => 'Você ainda precisa concluir a aceitação e verificação de créditos.',
            ];
        }

        if ($participante->status !== TopAgendaParticipante::STATUS_ATIVO) {
            return [
                'success' => false,
                'needs_acceptance' => false,
                'message' => 'Sua participação nesta roda não está ativa.',
            ];
        }

        $participante->update([
            'reconfirmado_em' => now(),
        ]);

        $agenda->logs()->create([
            'user_id' => $usuario->id,
            'acao' => TopAgendaLog::ACAO_RECONFIRMACAO,
            'descricao' => "Participante {$usuario->name} reconfirmou presença na rodada regressiva.",
            'dados_novos' => [
                'reconfirmado_em' => now()->toIso8601String(),
                'rodada' => $agenda->reconfirmacao_rodada,
            ],
        ]);

        return [
            'success' => true,
            'needs_acceptance' => false,
            'participante' => $participante->fresh(),
            'message' => 'Presença reconfirmada com sucesso! Nos vemos na Roda de Composição.',
        ];
    }

    /**
     * Varredura agendada (cron): dispara notificações de reconfirmação regressiva
     * baseadas nas metades sucessivas do tempo restante até a data da roda.
     */
    public function processarReconfirmacoesRegressivas(?Carbon $agora = null): int
    {
        $agora = $agora ?: now();
        $agendas = TopAgenda::query()
            ->whereIn('status', [TopAgenda::STATUS_AGENDADA, TopAgenda::STATUS_REMARCADA])
            ->where('data_hora', '>', $agora)
            ->whereNotNull('proxima_reconfirmacao_em')
            ->where('proxima_reconfirmacao_em', '<=', $agora)
            ->with(['gerente', 'projeto'])
            ->get();

        $processadas = 0;

        foreach ($agendas as $agenda) {
            DB::transaction(function () use ($agenda, $agora, &$processadas) {
                $lockedAgenda = TopAgenda::where('id', $agenda->id)->lockForUpdate()->first();
                if (
                    !$lockedAgenda ||
                    !$lockedAgenda->proxima_reconfirmacao_em ||
                    $lockedAgenda->proxima_reconfirmacao_em->gt($agora) ||
                    $lockedAgenda->data_hora->lte($agora)
                ) {
                    return;
                }

                $novaRodada = (int) ($lockedAgenda->reconfirmacao_rodada ?? 0) + 1;
                $participantes = $lockedAgenda->participantes()
                    ->whereIn('status', [TopAgendaParticipante::STATUS_ATIVO, TopAgendaParticipante::STATUS_PENDENTE])
                    ->where('user_id', '!=', $lockedAgenda->gerente_id)
                    ->with('usuario')
                    ->get();

                $acceptUrl = route('topagendas.convite.aceitar', ['id' => $lockedAgenda->id]);
                $confirmUrl = route('topagendas.convite.reconfirmar', ['id' => $lockedAgenda->id]);
                $gerente = $lockedAgenda->gerente;
                $notificadosIds = [];

                foreach ($participantes as $part) {
                    if (!$part->usuario) {
                        continue;
                    }
                    $usuario = $part->usuario;
                    $isPaid = $part->status === TopAgendaParticipante::STATUS_ATIVO;
                    $notificadosIds[] = $usuario->id;

                    $part->update(['ultima_reconfirmacao_enviada_em' => $agora]);

                    $actionLink = $isPaid ? $confirmUrl : $acceptUrl;
                    $actionLabel = $isPaid ? 'Reconfirmar Minha Presença' : 'Eu quero participar';
                    $internalLink = $isPaid
                        ? url("/topagendas/convite/{$lockedAgenda->id}/reconfirmar")
                        : url("/escritorio-virtual/topagendas?agenda={$lockedAgenda->id}&action=aceitar");

                    $this->dispatchThreeLayerNotification(
                        recipient: $usuario,
                        platformType: 'topagenda_reconfirmacao',
                        platformTitle: "⏳ Reconfirmação #{$novaRodada}: {$lockedAgenda->titulo}",
                        platformMessage: "Reconfirme sua presença na roda marcada para " . $lockedAgenda->data_hora->format('d/m/Y H:i') . ". " . $this->formatarResumoFinanceiroNotificacao($lockedAgenda),
                        platformActionUrl: $internalLink,
                        platformButtons: [
                            ['label' => $actionLabel, 'url' => $internalLink, 'primary' => true],
                        ],
                        pushTitle: "TopAgendas: Reconfirme sua Presença",
                        pushBody: "Lembrete #{$novaRodada} para \"{$lockedAgenda->titulo}\". Clique para confirmar antes do prazo.",
                        pushActionUrl: $actionLink,
                        pushTag: "topagenda-reconfirmacao-{$lockedAgenda->id}-{$novaRodada}",
                        mailable: $gerente ? new TopAgendaReconfirmationMail(
                            agenda: $lockedAgenda,
                            recipient: $usuario,
                            gerente: $gerente,
                            confirmUrl: $confirmUrl,
                            acceptUrl: $acceptUrl,
                            isAlreadyPaid: $isPaid,
                            rodada: $novaRodada
                        ) : null,
                        senderId: $lockedAgenda->gerente_id,
                        agendaId: $lockedAgenda->id,
                        priority: 'high'
                    );
                }

                // Calcula metade do tempo restante atual -> próxima reconfirmação
                $proxima = TopAgenda::calcularProximaReconfirmacao($agora, $lockedAgenda->data_hora);

                $lockedAgenda->update([
                    'ultima_reconfirmacao_em' => $agora,
                    'reconfirmacao_rodada' => $novaRodada,
                    'proxima_reconfirmacao_em' => $proxima,
                ]);

                $lockedAgenda->logs()->create([
                    'user_id' => null,
                    'acao' => TopAgendaLog::ACAO_RECONFIRMACAO,
                    'descricao' => "Disparo automático da rodada de reconfirmação #{$novaRodada}",
                    'notificados_count' => count($notificadosIds),
                    'notificados_ids' => $notificadosIds,
                    'dados_novos' => [
                        'rodada' => $novaRodada,
                        'proxima_reconfirmacao_em' => $proxima?->toIso8601String(),
                    ],
                ]);

                $processadas++;
            });
        }

        return $processadas;
    }

    /**
     * Rotina agendada (cron): varre agendas no prazo limite de antecedência da realização e cancela
     * automaticamente participantes pendentes/não confirmados, aplicando retenção de 50%
     * e devolução de 50% para creditos_rodas se já houver créditos investidos.
     */
    public function processarCancelamentosPorPrazo(?Carbon $agora = null): array
    {
        $agora = $agora ?: now();
        $dias = TopAgenda::obterPrazoCancelamentoDias();
        $limiteCorte = $agora->copy()->addDays($dias);
        $textoDias = $dias == 1 ? '1 dia antes' : "{$dias} dias antes";

        $agendas = TopAgenda::query()
            ->whereIn('status', [TopAgenda::STATUS_AGENDADA, TopAgenda::STATUS_REMARCADA])
            ->where('data_hora', '>', $agora)
            ->where('data_hora', '<=', $limiteCorte)
            ->with(['gerente'])
            ->get();

        $agendasVerificadas = 0;
        $participantesCancelados = 0;

        foreach ($agendas as $agenda) {
            $agendasVerificadas++;

            $participantesAlvo = $agenda->participantes()
                ->where('papel', '!=', 'gerente')
                ->whereIn('status', [TopAgendaParticipante::STATUS_PENDENTE, TopAgendaParticipante::STATUS_ATIVO])
                ->get();

            foreach ($participantesAlvo as $part) {
                $naoConfirmouPendente = $part->status === TopAgendaParticipante::STATUS_PENDENTE;
                $naoReconfirmouAposAviso = $part->status === TopAgendaParticipante::STATUS_ATIVO
                    && $part->ultima_reconfirmacao_enviada_em !== null
                    && ($part->reconfirmado_em === null || $part->reconfirmado_em->lt($part->ultima_reconfirmacao_enviada_em));

                if ($naoConfirmouPendente || $naoReconfirmouAposAviso) {
                    $res = $this->cancelarParticipacaoComRegra(
                        $agenda,
                        $part,
                        true,
                        $naoConfirmouPendente
                            ? "Cancelamento automático: prazo limite de {$textoDias} da roda expirado sem aceite."
                            : "Cancelamento automático: reconfirmação não realizada até o limite de {$textoDias} da roda.",
                        $agora
                    );

                    if (!empty($res['success'])) {
                        $participantesCancelados++;
                    }
                }
            }

            if (empty($agenda->auto_cancel_processado_em)) {
                $agenda->update(['auto_cancel_processado_em' => $agora]);
            }
        }

        return [
            'agendas_verificadas' => $agendasVerificadas,
            'participantes_cancelados' => $participantesCancelados,
        ];
    }

    /**
     * Busca dados para a vitrine pública de rodas ativas em /topagendas.
     */
    public function getVitrinePublica(array $filtros = [], ?int $userId = null): array
    {
        $relations = [
            'gerente:id,name,nome_artistico,profile_photo',
            'projeto:id,name,slug,logo,primary_color,secondary_color',
            'participantesAtivos.usuario:id,name,nome_artistico,profile_photo',
        ];

        if ($userId) {
            $relations['participantes'] = function ($q) use ($userId) {
                $q->where('user_id', $userId);
            };
        }

        $query = TopAgenda::query()
            ->publicas()
            ->with($relations);

        if (!empty($filtros['search'])) {
            $term = '%' . trim($filtros['search']) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('titulo', 'LIKE', $term)
                  ->orWhere('descricao', 'LIKE', $term)
                  ->orWhereHas('projeto', fn($pq) => $pq->where('name', 'LIKE', $term))
                  ->orWhereHas('gerente', fn($gq) => $gq->where('name', 'LIKE', $term)->orWhere('nome_artistico', 'LIKE', $term));
            });
        }

        if (!empty($filtros['project_id'])) {
            $query->where('project_id', $filtros['project_id']);
        }

        if (!empty($filtros['date_from'])) {
            $query->where('data', '>=', $filtros['date_from']);
        }

        if (!empty($filtros['date_to'])) {
            $query->where('data', '<=', $filtros['date_to']);
        }

        $perPage = $filtros['per_page'] ?? 100;
        $rodas = $query->paginate($perPage);

        if ($userId) {
            $rodas->getCollection()->transform(function ($roda) {
                $roda->minha_participacao = $roda->participantes ? $roda->participantes->first() : null;
                return $roda;
            });
        }

        return [
            'rodas' => $rodas,
            'total_ativas' => TopAgenda::publicas()->count(),
        ];
    }
}
