<?php

namespace Tests\Feature;

use App\Mail\TopAgendaBatchCanceledMail;
use App\Mail\TopAgendaCanceledMail;
use App\Mail\TopAgendaInvitationMail;
use App\Mail\TopAgendaReconfirmationMail;
use App\Mail\TopAgendaWelcomeMail;
use App\Models\PlatformNotification;
use App\Models\Project;
use App\Models\Role;
use App\Models\TopAgenda;
use App\Models\TopAgendaParticipante;
use App\Models\User;
use App\Notifications\WebPushNotification;
use App\Services\TopAgendaService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class TopAgendaFeatureTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(
            ['slug' => 'compositor'],
            ['name' => 'Compositor', 'active' => 1]
        );

        Role::firstOrCreate(
            ['slug' => 'admin'],
            ['name' => 'Administrador', 'active' => 1]
        );

        Role::firstOrCreate(
            ['slug' => 'super-admin'],
            ['name' => 'Super Administrador', 'active' => 1]
        );
    }

    public function test_manager_can_create_and_edit_agenda_with_standard_title_and_three_layer_notifications(): void
    {
        Mail::fake();
        Notification::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $p1 = User::factory()->create(['credits' => 25, 'creditos_rodas' => 5]);
        \App\Models\PushSubscription::create([
            'subscribable_type' => User::class,
            'subscribable_id' => $p1->id,
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/test-endpoint-' . uniqid(),
            'public_key' => 'test-pub-key',
            'auth_token' => 'test-auth-token',
            'content_encoding' => 'aesgcm',
            'is_active' => true,
        ]);
        $p2 = User::factory()->create(['credits' => 4, 'creditos_rodas' => 0]);

        $project = Project::create([
            'name' => 'Projeto Eu + Um',
            'slug' => 'eu-mais-um-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        $dataAlvo = now()->addDays(10)->format('Y-m-d');
        $dataFormatada = Carbon::parse($dataAlvo)->format('d/m/Y');

        $response = $this->actingAs($gerente)->post(route('topagendas.store'), [
            'titulo' => 'Título Manual Ignorado',
            'descricao' => 'Criação do refrão da faixa 1',
            'data' => $dataAlvo,
            'hora' => '15:30',
            'custo_roda_creditos' => 12,
            'custo_guia_estimado' => 180.00,
            'project_id' => $project->id,
            'is_public' => true,
            'participantes_ids' => [$p1->id, $p2->id],
        ]);

        $response->assertRedirect(route('topagendas.index'));

        $tituloEsperado = "Rodada de Composição - {$dataFormatada} - 15:30";
        $this->assertDatabaseHas('top_agendas', [
            'titulo' => $tituloEsperado,
            'custo_roda_creditos' => 12,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => 1,
        ]);

        $agenda = TopAgenda::where('gerente_id', $gerente->id)->firstOrFail();
        $this->assertEquals($tituloEsperado, $agenda->titulo);
        $this->assertNotNull($agenda->proxima_reconfirmacao_em);

        // Verifica participantes criados com status financeiro pendente
        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $p1->id,
            'status' => 'pendente',
            'status_financeiro' => 'pendente',
        ]);

        // Verifica as 3 camadas na criação (Plataforma, WebPush, E-mail com transparência de custo e botão "Eu quero participar")
        $notif = PlatformNotification::where('receiver_id', $p1->id)
            ->where('type', 'topagenda_convite')
            ->first();
        $this->assertNotNull($notif);
        $this->assertStringContainsString('infraestrutura da plataforma e a produção da guia musical', $notif->message);
        $this->assertEquals('Eu quero participar', $notif->action_data['buttons'][0]['label'] ?? null);

        Notification::assertSentTo($p1, WebPushNotification::class);
        Mail::assertQueued(TopAgendaInvitationMail::class, function (TopAgendaInvitationMail $mail) use ($p1) {
            $html = $mail->render();
            return $mail->recipient->id === $p1->id
                && str_contains($html, 'infraestrutura da plataforma e a produção da guia musical')
                && str_contains($html, 'Eu quero participar')
                && str_contains($html, '12 créditos');
        });

        // Edição da agenda regenera o título padrão e dispara notificações nas 3 camadas
        $novaData = now()->addDays(12)->format('Y-m-d');
        $novaDataFormatada = Carbon::parse($novaData)->format('d/m/Y');

        $editResponse = $this->actingAs($gerente)->put(route('topagendas.update', $agenda->id), [
            'descricao' => 'Pauta atualizada',
            'data' => $novaData,
            'hora' => '19:45',
            'custo_roda_creditos' => 16,
            'custo_guia_estimado' => 200.00,
            'project_id' => $project->id,
            'is_public' => true,
            'participantes_ids' => [$p1->id, $p2->id],
        ]);
        $editResponse->assertSessionHas('success');

        $agenda->refresh();
        $this->assertEquals("Rodada de Composição - {$novaDataFormatada} - 19:45", $agenda->titulo);
        $this->assertEquals(16, $agenda->custo_roda_creditos);

        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $p1->id,
            'type' => 'topagenda_edicao',
        ]);
    }

    public function test_composer_search_endpoint_returns_real_time_credit_balance(): void
    {
        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $compositor = User::factory()->create([
            'name' => 'Tony Hitmaker',
            'nome_artistico' => 'Tony Top',
            'email' => 'tony@compositor.top',
            'credits' => 18,
            'creditos_rodas' => 7,
        ]);
        $compositor->assignRole('compositor');

        $res = $this->actingAs($gerente)
            ->getJson(route('topagendas.compositores.buscar', ['q' => 'tony']));

        $res->assertOk();
        $encontrado = collect($res->json('compositores'))->firstWhere('id', $compositor->id);
        $this->assertNotNull($encontrado);
        $this->assertEquals(18, $encontrado['credits']);
        $this->assertEquals(7, $encontrado['creditos_rodas']);
        $this->assertEquals(25, $encontrado['saldo_rodas_total']);

        // Test filtering by project_id
        $projA = Project::create(['name' => 'Projeto A', 'slug' => 'proj-a-' . uniqid(), 'active' => true]);
        $projB = Project::create(['name' => 'Projeto B', 'slug' => 'proj-b-' . uniqid(), 'active' => true]);
        $compositor->projects()->attach($projA->id, ['active' => true]);

        // When searching in Proj A, composer is found
        $resProjA = $this->actingAs($gerente)
            ->getJson(route('topagendas.compositores.buscar', ['q' => 'tony', 'project_id' => $projA->id]));
        $resProjA->assertOk();
        $this->assertNotNull(collect($resProjA->json('compositores'))->firstWhere('id', $compositor->id));

        // When searching in Proj B, composer is NOT found
        $resProjB = $this->actingAs($gerente)
            ->getJson(route('topagendas.compositores.buscar', ['q' => 'tony', 'project_id' => $projB->id]));
        $resProjB->assertOk();
        $this->assertNull(collect($resProjB->json('compositores'))->firstWhere('id', $compositor->id));

        // Composer attached to project WITHOUT role 'compositor' or 'nome_artistico' is ALSO found when searching by project_id
        $membroSemRole = User::factory()->create([
            'name' => 'Cris Oliver',
            'nome_artistico' => null,
            'email' => 'cris-test@example.com',
        ]);
        $membroSemRole->projects()->attach($projA->id, ['active' => true]);

        $resMembro = $this->actingAs($gerente)
            ->getJson(route('topagendas.compositores.buscar', ['project_id' => $projA->id]));
        $resMembro->assertOk();
        $this->assertNotNull(collect($resMembro->json('compositores'))->firstWhere('id', $membroSemRole->id));
    }

    public function test_acceptance_checks_credits_and_debits_roda_credits_first(): void
    {
        Mail::fake();

        $gerente = User::factory()->create();
        $semSaldo = User::factory()->create(['credits' => 3, 'creditos_rodas' => 2]); // total 5 < 10
        $comSaldo = User::factory()->create(['credits' => 10, 'creditos_rodas' => 4]); // total 14 >= 10

        $project = Project::create(['name' => 'Proj Créditos', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda Pop',
            'data' => now()->addDays(5)->format('Y-m-d'),
            'hora' => '18:00:00',
            'data_hora' => now()->addDays(5)->setTime(18, 0),
            'custo_roda_creditos' => 10,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda->adicionarParticipante($semSaldo->id);
        $agenda->adicionarParticipante($comSaldo->id);

        // 1. Usuário sem saldo suficiente recebe 422 insufficient_credits para abrir o checkout
        $resInsuficiente = $this->actingAs($semSaldo)
            ->postJson(route('topagendas.aceitar', $agenda->id));

        $resInsuficiente->assertStatus(422)
            ->assertJson([
                'success' => false,
                'insufficient_credits' => true,
                'required' => 10,
                'available' => 5,
                'missing' => 5,
            ]);

        // 2. Usuário com saldo suficiente debita primeiro creditos_rodas (4) e depois credits normais (6)
        $resAceite = $this->actingAs($comSaldo)
            ->postJson(route('topagendas.aceitar', $agenda->id));

        $resAceite->assertOk()
            ->assertJson([
                'success' => true,
                'insufficient_credits' => false,
                'creditos_rodas_debited' => 4,
                'creditos_normais_debited' => 6,
            ]);

        $comSaldo->refresh();
        $this->assertEquals(0, $comSaldo->creditos_rodas);
        $this->assertEquals(4, $comSaldo->credits);

        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $comSaldo->id,
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
            'creditos_investidos' => 10,
            'creditos_rodas_debited' => 4,
            'creditos_normais_debited' => 6,
        ]);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $comSaldo->id,
            'type' => 'debit',
            'category' => 'topagenda_participacao',
            'amount' => 10,
        ]);

        // Verifica envio do e-mail de boas-vindas com todas as informações da roda
        Mail::assertQueued(TopAgendaWelcomeMail::class, function ($mail) use ($agenda, $comSaldo) {
            return $mail->agenda->id === $agenda->id
                && $mail->recipient->id === $comSaldo->id
                && $mail->custoInvestido === 10
                && $mail->usarRodas === 4
                && $mail->usarNormais === 6;
        });
    }

    public function test_regressive_halves_reconfirmation_and_two_day_auto_cancel_with_50_percent_retention(): void
    {
        Mail::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $pPagoNaoReconfirmou = User::factory()->create(['credits' => 20, 'creditos_rodas' => 0]);
        $pPagoReconfirmou = User::factory()->create(['credits' => 20, 'creditos_rodas' => 0]);
        $pPendenteInerte = User::factory()->create(['credits' => 20, 'creditos_rodas' => 0]);

        $project = Project::create(['name' => 'Proj Automação', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $inicio = Carbon::parse('2026-11-10 12:00:00');
        Carbon::setTestNow($inicio);

        $service = app(TopAgendaService::class);
        $agenda = $service->criarAgenda($gerente, [
            'data' => '2026-11-20',
            'hora' => '12:00:00',
            'custo_roda_creditos' => 10,
            'project_id' => $project->id,
            'participantes_ids' => [$pPagoNaoReconfirmou->id, $pPagoReconfirmou->id, $pPendenteInerte->id],
        ]);

        // 10 dias de antecedência -> primeira metade em exatos 5 dias (2026-11-15 12:00:00)
        $this->assertEquals('2026-11-15 12:00:00', $agenda->proxima_reconfirmacao_em->format('Y-m-d H:i:s'));

        // Os dois primeiros aceitam e pagam 10 créditos no dia 0
        $service->aceitarParticipacao($agenda, $pPagoNaoReconfirmou);
        $service->aceitarParticipacao($agenda, $pPagoReconfirmou);

        // Avança para metade do tempo (dia 5 -> restam 5 dias)
        $meio = Carbon::parse('2026-11-15 12:00:00');
        Carbon::setTestNow($meio);

        $processadas = $service->processarReconfirmacoesRegressivas($meio);
        $this->assertEquals(1, $processadas);

        $agenda->refresh();
        $this->assertEquals(1, $agenda->reconfirmacao_rodada);
        // Próxima metade do tempo restante (5 dias / 2 = 2,5 dias = 60 horas -> 2026-11-18 00:00:00)
        $this->assertEquals('2026-11-18 00:00:00', $agenda->proxima_reconfirmacao_em->format('Y-m-d H:i:s'));

        Mail::assertQueued(TopAgendaReconfirmationMail::class);

        // Apenas $pPagoReconfirmou clica no link de reconfirmação
        $this->actingAs($pPagoReconfirmou)
            ->get(route('topagendas.convite.reconfirmar', $agenda->id))
            ->assertRedirect('/escritorio-virtual/topagendas?agenda=' . $agenda->id);

        // Avança para o limite de 2 dias antes da roda (2026-11-18 12:00:00)
        $corteDoisDias = Carbon::parse('2026-11-18 12:00:00');
        Carbon::setTestNow($corteDoisDias);

        $resAutoCancel = $service->processarCancelamentosPorPrazo($corteDoisDias);
        $this->assertEquals(2, $resAutoCancel['participantes_cancelados']);

        // $pPagoNaoReconfirmou teve 50% retidos (5) e 50% devolvidos exclusivamente para creditos_rodas (5)
        $pPagoNaoReconfirmou->refresh();
        $this->assertEquals(10, $pPagoNaoReconfirmou->credits);
        $this->assertEquals(5, $pPagoNaoReconfirmou->creditos_rodas);

        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $pPagoNaoReconfirmou->id,
            'status' => TopAgendaParticipante::STATUS_CANCELADO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_ESTORNADO_PARCIAL,
            'creditos_retidos' => 5,
            'creditos_estornados_rodas' => 5,
        ]);

        // $pPendenteInerte foi cancelado por prazo sem créditos a estornar
        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $pPendenteInerte->id,
            'status' => TopAgendaParticipante::STATUS_CANCELADO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_CANCELADO_PRAZO,
        ]);

        // $pPagoReconfirmou permanece ativo e confirmado!
        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $pPagoReconfirmou->id,
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
        ]);

        Carbon::setTestNow();
    }

    public function test_manual_withdrawal_retains_50_percent_and_refunds_50_percent_to_roda_credits(): void
    {
        $gerente = User::factory()->create();
        $participante = User::factory()->create(['credits' => 12, 'creditos_rodas' => 0]);
        $project = Project::create(['name' => 'Proj Desistência', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda Manual',
            'data' => now()->addDays(6)->format('Y-m-d'),
            'hora' => '18:00:00',
            'data_hora' => now()->addDays(6)->setTime(18, 0),
            'custo_roda_creditos' => 8,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda->adicionarParticipante($participante->id);
        $this->actingAs($participante)->postJson(route('topagendas.aceitar', $agenda->id))->assertOk();

        $participante->refresh();
        $this->assertEquals(4, $participante->credits);
        $this->assertEquals(0, $participante->creditos_rodas);

        // Cancela participação manualmente a 6 dias da roda (dentro do prazo de até 2 dias antes)
        $resCancel = $this->actingAs($participante)->postJson(route('topagendas.participacao.cancelar', $agenda->id), [
            'motivo' => 'Viagem imprevista',
        ]);

        $resCancel->assertOk()
            ->assertJson([
                'success' => true,
                'creditos_investidos' => 8,
                'creditos_retidos' => 4,
                'creditos_estornados_rodas' => 4,
                'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_ESTORNADO_PARCIAL,
            ]);

        $participante->refresh();
        $this->assertEquals(4, $participante->credits);
        $this->assertEquals(4, $participante->creditos_rodas);
    }

    public function test_reschedule_notifies_only_active_users(): void
    {
        $gerente = User::factory()->create();
        $pAtivo = User::factory()->create();
        $pDeclinado = User::factory()->create();
        $project = Project::create(['name' => 'Proj Reschedule', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda Pagode',
            'data' => now()->addDays(4)->format('Y-m-d'),
            'hora' => '14:00:00',
            'data_hora' => now()->addDays(4)->setTime(14, 0),
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda->adicionarParticipante($pAtivo->id);
        $agenda->aceitarParticipacao($pAtivo->id);

        $agenda->adicionarParticipante($pDeclinado->id);
        $agenda->declinarParticipacao($pDeclinado->id, 'Sem tempo');

        $novaData = now()->addDays(6)->format('Y-m-d');
        $this->actingAs($gerente)->post(route('topagendas.remarcar', $agenda->id), [
            'nova_data' => $novaData,
            'nova_hora' => '16:00',
            'motivo' => 'Novo horário de estúdio',
        ]);

        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $pAtivo->id,
            'type' => 'topagenda_remarcada',
        ]);
        $this->assertDatabaseMissing('platform_notifications', [
            'receiver_id' => $pDeclinado->id,
            'type' => 'topagenda_remarcada',
        ]);
    }

    public function test_cancellation_notifies_all_linked_users(): void
    {
        $gerente = User::factory()->create();
        $pAtivo = User::factory()->create();
        $pDeclinado = User::factory()->create();
        $project = Project::create(['name' => 'Proj Cancel', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda Rock',
            'data' => now()->addDays(2)->format('Y-m-d'),
            'hora' => '20:00:00',
            'data_hora' => now()->addDays(2)->setTime(20, 0),
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda->adicionarParticipante($pAtivo->id);
        $agenda->adicionarParticipante($pDeclinado->id);
        $agenda->declinarParticipacao($pDeclinado->id, 'Imprevisto');

        $this->actingAs($gerente)->post(route('topagendas.cancelar', $agenda->id), [
            'motivo' => 'Gripe do produtor',
        ]);

        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agenda->fresh()->status);

        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $pAtivo->id,
            'type' => 'topagenda_cancelada',
        ]);
        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $pDeclinado->id,
            'type' => 'topagenda_cancelada',
        ]);

        $notifAtivo = \App\Models\PlatformNotification::where('receiver_id', $pAtivo->id)
            ->where('type', 'topagenda_cancelada')
            ->first();
        $this->assertNotNull($notifAtivo);
        $this->assertStringContainsString('Gripe do produtor', $notifAtivo->message);
    }

    public function test_public_vitrine_and_convite_login_retention(): void
    {
        $gerente = User::factory()->create();
        $convidado = User::factory()->create([
            'email' => 'convidado@compositor.top',
            'password' => bcrypt('secret123'),
        ]);
        $convidado->assignRole('compositor');

        $project = Project::create(['name' => 'Proj Vitrine', 'slug' => 'proj-' . uniqid(), 'active' => true]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda Pública Aberta',
            'data' => now()->addDays(5)->format('Y-m-d'),
            'hora' => '19:00:00',
            'data_hora' => now()->addDays(5)->setTime(19, 0),
            'custo_roda_creditos' => 10,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        $response = $this->get(route('topagendas.vitrine'));
        $response->assertStatus(200);

        // 1. Visitante deslogado clica em "Eu quero participar" -> salva url.intended e redireciona para login
        $expectedTarget = url("/escritorio-virtual/topagendas?agenda={$agenda->id}&action=aceitar");
        $guestResponse = $this->get(route('topagendas.convite.aceitar', $agenda->id));
        $guestResponse->assertRedirect(route('login'));
        $this->assertEquals($expectedTarget, session('url.intended'));

        // 2. Ao fazer login pelo HitmakerAuthController, preserva url.intended e retorna o redirect da agenda
        $loginRes = $this->postJson(route('hitmaker.auth.login'), [
            'login' => 'convidado@compositor.top',
            'password' => 'secret123',
        ]);

        $loginRes->assertOk()
            ->assertJson([
                'success' => true,
                'redirect' => $expectedTarget,
            ]);
    }

    public function test_manager_can_create_agenda_with_recurrence(): void
    {
        Mail::fake();
        Notification::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $project = Project::create([
            'name' => 'Projeto Recorrente',
            'slug' => 'proj-recorrente-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        $dataInicial = now()->addDays(2)->format('Y-m-d');

        $response = $this->actingAs($gerente)->post(route('topagendas.store'), [
            'data' => $dataInicial,
            'hora' => '14:30',
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'project_id' => $project->id,
            'is_public' => false,
            'recorrencia_ativa' => true,
            'recorrencia_tipo' => 'semanal',
            'recorrencia_quantidade' => 3, // 3 repetições adicionais = 4 sessões no total
        ]);

        $response->assertRedirect(route('topagendas.index'));

        // Verifica se as 4 sessões foram criadas
        $agendas = TopAgenda::where('project_id', $project->id)->orderBy('data')->get();
        $this->assertCount(4, $agendas);

        $base = Carbon::parse($dataInicial);
        $this->assertEquals($base->format('Y-m-d'), $agendas[0]->data->format('Y-m-d'));
        $this->assertEquals($base->copy()->addWeeks(1)->format('Y-m-d'), $agendas[1]->data->format('Y-m-d'));
        $this->assertEquals($base->copy()->addWeeks(2)->format('Y-m-d'), $agendas[2]->data->format('Y-m-d'));
        $this->assertEquals($base->copy()->addWeeks(3)->format('Y-m-d'), $agendas[3]->data->format('Y-m-d'));

        // Verifica metadados de grupo de recorrência
        $grupoId = $agendas[0]->metadata['recorrencia']['grupo_id'] ?? null;
        $this->assertNotEmpty($grupoId);
        $this->assertEquals($grupoId, $agendas[1]->metadata['recorrencia']['grupo_id']);
        $this->assertEquals('semanal', $agendas[0]->metadata['recorrencia']['tipo']);
        $this->assertEquals(4, $agendas[0]->metadata['recorrencia']['total']);
    }

    public function test_welcome_mail_renders_correctly_with_all_roda_details(): void
    {
        $gerente = User::factory()->create([
            'name' => 'Néthone Carvalho',
            'nome_artistico' => 'Néthone Carvalho',
        ]);
        $recipient = User::factory()->create([
            'name' => 'Compositor Hitmaker',
            'nome_artistico' => 'Hit Composer',
            'email' => 'hitmaker@compositor.top',
        ]);

        $project = Project::create([
            'name' => 'TOPHITSBRASIL',
            'slug' => 'tophitsbrasil-' . uniqid(),
            'active' => true,
        ]);

        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 18/11/2026 - 21:15',
            'descricao' => 'Estudem o artista Genivaldo Lacerda.',
            'data' => '2026-11-18',
            'hora' => '21:15:00',
            'data_hora' => Carbon::parse('2026-11-18 21:15:00'),
            'duracao_minutos' => 90,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150.00,
            'local_ou_link' => 'https://meet.jit.si/toprodas-teste-123',
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        $mailable = new TopAgendaWelcomeMail(
            agenda: $agenda,
            recipient: $recipient,
            custoInvestido: 10,
            usarRodas: 4,
            usarNormais: 6
        );

        $rendered = $mailable->render();

        $this->assertStringContainsString('Bem-vindo(a) à Roda de Composição!', $rendered);
        $this->assertStringContainsString('Rodada de Composição - 18/11/2026 - 21:15', $rendered);
        $this->assertStringContainsString('Néthone Carvalho', $rendered);
        $this->assertStringContainsString('TOPHITSBRASIL', $rendered);
        $this->assertStringContainsString('10 créditos', $rendered);
        $this->assertStringContainsString('150 créditos', $rendered);
        $this->assertStringContainsString('Estudem o artista Genivaldo Lacerda', $rendered);
        $this->assertStringContainsString('https://meet.jit.si/toprodas-teste-123', $rendered);
        $this->assertStringContainsString('Regra de Cancelamento e Reconfirmação', $rendered);
    }

    public function test_canceled_mail_renders_correctly_without_redundant_date_and_time(): void
    {
        $gerente = User::factory()->create([
            'nome_artistico' => 'Néthone Carvalho',
        ]);
        $recipient = User::factory()->create([
            'nome_artistico' => 'Fa Mendes',
        ]);
        $project = Project::create([
            'name' => 'TopHitsBrasil',
            'slug' => 'tophitsbrasil-' . uniqid(),
            'active' => true,
        ]);
        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 05/05/2027 - 21:15',
            'data' => '2027-05-05',
            'hora' => '21:15:00',
            'data_hora' => Carbon::parse('2027-05-05 21:15:00'),
            'duracao_minutos' => 90,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $mailable = new TopAgendaCanceledMail(
            agenda: $agenda,
            recipient: $recipient,
            gerente: $gerente,
            motivo: 'Estamos encerrando o projeto.',
            teveEstorno: false,
            creditosEstornados: 0
        );

        $rendered = $mailable->render();

        $this->assertStringContainsString('Informamos que a sessão de composição <strong>"Rodada de Composição - 05/05/2027 - 21:15"</strong> foi cancelada por <strong>Néthone Carvalho</strong>.', $rendered);
        $this->assertStringNotContainsString('que estava prevista para', $rendered);
    }

    public function test_creator_cannot_self_add_via_checkout_and_is_exempt_from_fees(): void
    {
        $project = Project::create([
            'name' => 'Projeto Eu + Um',
            'slug' => 'eu-mais-um-' . uniqid(),
            'active' => true,
        ]);
        $gerente = User::factory()->create(['credits' => 100, 'creditos_rodas' => 50]);
        $gerente->assignRole('compositor');

        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 20/11/2026 - 20:00',
            'data' => now()->addDays(5)->format('Y-m-d'),
            'hora' => '20:00:00',
            'data_hora' => now()->addDays(5)->setTime(20, 0),
            'custo_roda_creditos' => 15,
            'custo_guia_estimado' => 150.00,
            'status' => 'agendada',
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        // Gerente já é inserido como participante confirmado na criação
        $agenda->participantes()->create([
            'user_id' => $gerente->id,
            'status' => 'ativo',
            'status_financeiro' => 'pago',
            'papel' => 'gerente',
            'convidado_por' => $gerente->id,
            'creditos_investidos' => 0,
        ]);

        // 1. Tentar aceitar/comprar participação na própria roda
        $response = $this->actingAs($gerente)->postJson(route('topagendas.aceitar', $agenda->id));
        $response->assertStatus(400);
        $response->assertJson([
            'success' => false,
            'is_gerente' => true,
            'is_exempt' => true,
            'already_participant' => true,
        ]);

        // Nenhum crédito é debitado do facilitador
        $gerente->refresh();
        $this->assertEquals(100, $gerente->credits);
        $this->assertEquals(50, $gerente->creditos_rodas);
        $this->assertDatabaseMissing('transactions', [
            'user_id' => $gerente->id,
            'category' => 'topagenda_participacao',
        ]);

        // 2. Link público de convite não empurra o facilitador para checkout
        $conviteResponse = $this->actingAs($gerente)->get(route('topagendas.convite.aceitar', $agenda->id));
        $conviteResponse->assertRedirect("/escritorio-virtual/topagendas?agenda={$agenda->id}");
        $this->assertStringNotContainsString('action=aceitar', $conviteResponse->headers->get('Location'));
    }

    public function test_administrator_is_exempt_from_any_fee_when_confirming_presence(): void
    {
        $project = Project::create([
            'name' => 'Projeto Admin Roda',
            'slug' => 'admin-roda-' . uniqid(),
            'active' => true,
        ]);
        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $admin = User::factory()->create(['credits' => 0, 'creditos_rodas' => 0]);
        $admin->assignRole('admin');

        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 22/11/2026 - 19:00',
            'data' => now()->addDays(6)->format('Y-m-d'),
            'hora' => '19:00:00',
            'data_hora' => now()->addDays(6)->setTime(19, 0),
            'custo_roda_creditos' => 25,
            'custo_guia_estimado' => 180.00,
            'status' => 'agendada',
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        // Admin com 0 créditos confirma presença na roda de 25 créditos
        $response = $this->actingAs($admin)->postJson(route('topagendas.aceitar', $agenda->id));
        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'insufficient_credits' => false,
        ]);

        // Verifica que o admin foi confirmado com 0 créditos investidos (isento de qualquer taxa)
        $this->assertDatabaseHas('top_agenda_participantes', [
            'top_agenda_id' => $agenda->id,
            'user_id' => $admin->id,
            'status' => 'ativo',
            'status_financeiro' => 'pago',
            'creditos_investidos' => 0,
            'creditos_rodas_debited' => 0,
            'creditos_normais_debited' => 0,
        ]);

        // Nenhuma transação financeira de débito gerada para o administrador
        $this->assertDatabaseMissing('transactions', [
            'user_id' => $admin->id,
            'category' => 'topagenda_participacao',
        ]);
    }

    public function test_active_participant_cannot_re_enroll_unless_they_cancel_first_and_re_enrolling_debits_balance_correctly(): void
    {
        Mail::fake();

        $project = Project::create([
            'name' => 'Projeto Re-inscrição',
            'slug' => 'reinscricao-' . uniqid(),
            'active' => true,
        ]);
        $gerente = User::factory()->create();
        $compositor = User::factory()->create([
            'credits' => 10,
            'creditos_rodas' => 10, // Total: 20 créditos
        ]);

        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 25/11/2026 - 19:30',
            'data' => now()->addDays(6)->format('Y-m-d'),
            'hora' => '19:30:00',
            'data_hora' => now()->addDays(6)->setTime(19, 30),
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150.00,
            'status' => 'agendada',
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        // 1. Primeira inscrição: debita 10 créditos de creditos_rodas
        $res1 = $this->actingAs($compositor)->postJson(route('topagendas.aceitar', $agenda->id));
        $res1->assertOk()
            ->assertJson([
                'success' => true,
                'available' => 10,
                'saldo_rodas_total' => 10,
                'creditos_rodas_debited' => 10,
                'creditos_normais_debited' => 0,
            ]);

        $compositor->refresh();
        $this->assertEquals(0, $compositor->creditos_rodas);
        $this->assertEquals(10, $compositor->credits);
        $this->assertEquals(10, $compositor->saldo_rodas_total);

        // 2. Tentar se inscrever uma SEGUNDA VEZ enquanto ATIVO: DEVE SER BLOQUEADO!
        $resDuplicada = $this->actingAs($compositor)->postJson(route('topagendas.aceitar', $agenda->id));
        $resDuplicada->assertStatus(400)
            ->assertJson([
                'success' => false,
                'already_enrolled' => true,
            ]);

        // Saldo NÃO pode ser alterado
        $compositor->refresh();
        $this->assertEquals(10, $compositor->saldo_rodas_total);

        // 3. Participante CANCELA sua inscrição
        $resCancel = $this->actingAs($compositor)->postJson(
            route('topagendas.participacao.cancelar', $agenda->id),
            ['motivo' => 'Preciso remarcar meu compromisso']
        );
        $resCancel->assertOk();

        // 50% estornado para creditos_rodas (5 créditos)
        $compositor->refresh();
        $this->assertEquals(5, $compositor->creditos_rodas);
        $this->assertEquals(10, $compositor->credits);
        $this->assertEquals(15, $compositor->saldo_rodas_total);

        $participante = $agenda->participantes()->where('user_id', $compositor->id)->first();
        $this->assertEquals(TopAgendaParticipante::STATUS_CANCELADO, $participante->status);
        $this->assertNotNull($participante->cancelado_em);

        // 4. Participante resolve SE INSCREVER NOVAMENTE após ter cancelado: DEVE SER PERMITIDO!
        $resReinscrever = $this->actingAs($compositor)->postJson(route('topagendas.aceitar', $agenda->id));
        $resReinscrever->assertOk()
            ->assertJson([
                'success' => true,
                'available' => 5,
                'saldo_rodas_total' => 5,
                'creditos_rodas_debited' => 5,
                'creditos_normais_debited' => 5,
            ]);

        // Saldo final: 0 creditos_rodas + 5 créditos regulares = 5 total
        $compositor->refresh();
        $this->assertEquals(0, $compositor->creditos_rodas);
        $this->assertEquals(5, $compositor->credits);
        $this->assertEquals(5, $compositor->saldo_rodas_total);

        // Participante volta a ficar ATIVO, PAGO e cancelado_em é limpo
        $participante->refresh();
        $this->assertEquals(TopAgendaParticipante::STATUS_ATIVO, $participante->status);
        $this->assertEquals(TopAgendaParticipante::STATUS_FINANCEIRO_PAGO, $participante->status_financeiro);
        $this->assertNull($participante->cancelado_em);
        $this->assertEquals(10, $participante->creditos_investidos);
    }

    public function test_manager_can_remove_participant_from_single_agenda(): void
    {
        Mail::fake();
        Notification::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $project = Project::create([
            'name' => 'Projeto Remoção Single',
            'slug' => 'proj-remocao-single-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        $agenda1 = TopAgenda::create([
            'titulo' => 'Roda 1',
            'data' => now()->addDays(3)->format('Y-m-d'),
            'hora' => '15:00:00',
            'data_hora' => now()->addDays(3)->setTime(15, 0),
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda2 = TopAgenda::create([
            'titulo' => 'Roda 2',
            'data' => now()->addDays(10)->format('Y-m-d'),
            'hora' => '15:00:00',
            'data_hora' => now()->addDays(10)->setTime(15, 0),
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $compositor = User::factory()->create(['credits' => 20]);
        $compositor->assignRole('compositor');

        $agenda1->participantes()->create([
            'user_id' => $compositor->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'papel' => 'participante',
        ]);

        $agenda2->participantes()->create([
            'user_id' => $compositor->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'papel' => 'participante',
        ]);

        $response = $this->actingAs($gerente)->delete(
            route('topagendas.participantes.remover', ['id' => $agenda1->id, 'userId' => $compositor->id]),
            ['motivo' => 'Indisponível neste dia', 'remover_futuras' => false]
        );

        $response->assertSessionHas('success', 'Participante removido da roda de composição.');

        $part1 = $agenda1->participantes()->where('user_id', $compositor->id)->first();
        $this->assertEquals(TopAgendaParticipante::STATUS_REMOVIDO, $part1->status);
        $this->assertEquals('Indisponível neste dia', $part1->motivo_recusa);

        $part2 = $agenda2->participantes()->where('user_id', $compositor->id)->first();
        $this->assertEquals(TopAgendaParticipante::STATUS_PENDENTE, $part2->status);
    }

    public function test_manager_can_remove_participant_from_agenda_and_all_future_agendas_with_credit_refund(): void
    {
        Mail::fake();
        Notification::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $project = Project::create([
            'name' => 'Projeto Remoção Futuras',
            'slug' => 'proj-remocao-futuras-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        $agenda1 = TopAgenda::create([
            'titulo' => 'Roda Principal',
            'data' => now()->addDays(2)->format('Y-m-d'),
            'hora' => '14:00:00',
            'data_hora' => now()->addDays(2)->setTime(14, 0),
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda2 = TopAgenda::create([
            'titulo' => 'Roda Futura 1',
            'data' => now()->addDays(7)->format('Y-m-d'),
            'hora' => '14:00:00',
            'data_hora' => now()->addDays(7)->setTime(14, 0),
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $agenda3 = TopAgenda::create([
            'titulo' => 'Roda Futura 2',
            'data' => now()->addDays(14)->format('Y-m-d'),
            'hora' => '14:00:00',
            'data_hora' => now()->addDays(14)->setTime(14, 0),
            'duracao_minutos' => 60,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $compositor = User::factory()->create(['credits' => 15, 'creditos_rodas' => 5]);
        $compositor->assignRole('compositor');

        // Agenda 1: Pendente
        $agenda1->participantes()->create([
            'user_id' => $compositor->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'papel' => 'participante',
        ]);

        // Agenda 2: Confirmado e pago (10 créditos investidos: 5 rodas + 5 normais)
        $agenda2->participantes()->create([
            'user_id' => $compositor->id,
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
            'creditos_investidos' => 10,
            'creditos_rodas_debited' => 5,
            'creditos_normais_debited' => 5,
            'papel' => 'participante',
        ]);

        // Agenda 3: Pendente
        $agenda3->participantes()->create([
            'user_id' => $compositor->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'papel' => 'participante',
        ]);

        // Remove com remover_futuras = true
        $response = $this->actingAs($gerente)->delete(
            route('topagendas.participantes.remover', ['id' => $agenda1->id, 'userId' => $compositor->id]),
            ['motivo' => 'Não participará mais da temporada', 'remover_futuras' => true]
        );

        $response->assertSessionHas('success', 'Participante removido desta e de mais 2 agenda(s) futura(s).');

        // Todas as 3 agendas devem estar como REMOVIDO
        $this->assertEquals(TopAgendaParticipante::STATUS_REMOVIDO, $agenda1->participantes()->where('user_id', $compositor->id)->first()->status);
        $this->assertEquals(TopAgendaParticipante::STATUS_REMOVIDO, $agenda2->participantes()->where('user_id', $compositor->id)->first()->status);
        $this->assertEquals(TopAgendaParticipante::STATUS_REMOVIDO, $agenda3->participantes()->where('user_id', $compositor->id)->first()->status);

        // Estorno na Agenda 2: 5 normais + 5 rodas estornados para o usuário
        $compositor->refresh();
        $this->assertEquals(20, $compositor->credits); // 15 + 5
        $this->assertEquals(10, $compositor->creditos_rodas); // 5 + 5
    }

    public function test_manager_can_cancel_multiple_agendas_in_batch_with_automatic_refund_for_paid_participants_and_notification(): void
    {
        Mail::fake();

        $gerente = User::factory()->create([
            'nome_artistico' => 'Gerente Lote',
        ]);
        $gerente->assignRole('compositor');

        $compositorPago = User::factory()->create([
            'credits' => 10,
            'creditos_rodas' => 5,
            'nome_artistico' => 'Compositor Confirmado',
        ]);

        $compositorPendente = User::factory()->create([
            'credits' => 0,
            'creditos_rodas' => 0,
            'nome_artistico' => 'Compositor Pendente',
        ]);

        $project = Project::create([
            'name' => 'Projeto Lote',
            'slug' => 'proj-lote-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        // Cria 3 agendas
        $agenda1 = TopAgenda::create([
            'titulo' => 'Roda 1 - Lote',
            'data' => now()->addDays(5)->format('Y-m-d'),
            'hora' => '19:00:00',
            'data_hora' => now()->addDays(5)->setTime(19, 0),
            'duracao_minutos' => 90,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'custo_roda_creditos' => 10,
        ]);

        $agenda2 = TopAgenda::create([
            'titulo' => 'Roda 2 - Lote',
            'data' => now()->addDays(12)->format('Y-m-d'),
            'hora' => '19:00:00',
            'data_hora' => now()->addDays(12)->setTime(19, 0),
            'duracao_minutos' => 90,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'custo_roda_creditos' => 10,
        ]);

        $agenda3 = TopAgenda::create([
            'titulo' => 'Roda 3 - Lote',
            'data' => now()->addDays(19)->format('Y-m-d'),
            'hora' => '19:00:00',
            'data_hora' => now()->addDays(19)->setTime(19, 0),
            'duracao_minutos' => 90,
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'custo_roda_creditos' => 10,
        ]);

        // Agenda 1: CompositorPago está ATIVO e PAGO (deduziu 5 rodas e 5 normais)
        $agenda1->participantes()->create([
            'user_id' => $compositorPago->id,
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
            'creditos_investidos' => 10,
            'creditos_rodas_debited' => 5,
            'creditos_normais_debited' => 5,
            'papel' => 'participante',
        ]);

        // Agenda 2: CompositorPago está ATIVO e PAGO (deduziu 10 normais); CompositorPendente é apenas convidado pendente
        $agenda2->participantes()->create([
            'user_id' => $compositorPago->id,
            'status' => TopAgendaParticipante::STATUS_ATIVO,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PAGO,
            'creditos_investidos' => 10,
            'creditos_rodas_debited' => 0,
            'creditos_normais_debited' => 10,
            'papel' => 'participante',
        ]);
        $agenda2->participantes()->create([
            'user_id' => $compositorPendente->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PENDENTE,
            'creditos_investidos' => 0,
            'papel' => 'participante',
        ]);

        // Agenda 3: Apenas CompositorPendente convidado (sem nenhum débito de créditos)
        $agenda3->participantes()->create([
            'user_id' => $compositorPendente->id,
            'status' => TopAgendaParticipante::STATUS_PENDENTE,
            'status_financeiro' => TopAgendaParticipante::STATUS_FINANCEIRO_PENDENTE,
            'creditos_investidos' => 0,
            'papel' => 'participante',
        ]);

        // Envia requisição de cancelamento em lote das 3 agendas
        $response = $this->actingAs($gerente)->post(route('topagendas.cancelar-lote'), [
            'agenda_ids' => [$agenda1->id, $agenda2->id, $agenda3->id],
            'motivo' => 'Cancelamento de lote por readequação de agenda',
        ]);

        $response->assertSessionHas('success');

        // Verifica que todas as 3 agendas foram marcadas como canceladas
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agenda1->fresh()->status);
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agenda2->fresh()->status);
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agenda3->fresh()->status);

        // CompositorPago recebeu estorno de 20 créditos (15 normais + 5 rodas)
        $compositorPago->refresh();
        $this->assertEquals(25, $compositorPago->credits); // 10 originais + 5 de ag1 + 10 de ag2
        $this->assertEquals(10, $compositorPago->creditos_rodas); // 5 originais + 5 de ag1

        // CompositorPendente continuou com 0 créditos
        $compositorPendente->refresh();
        $this->assertEquals(0, $compositorPendente->credits);
        $this->assertEquals(0, $compositorPendente->creditos_rodas);

        // Verifica que foi enviado APENAS 1 ÚNICO E-MAIL agrupado para cada participante
        Mail::assertQueued(TopAgendaBatchCanceledMail::class, function ($mail) use ($compositorPago) {
            return (int) $mail->recipient->id === (int) $compositorPago->id &&
                   count($mail->agendasInfo) === 2 &&
                   $mail->teveEstorno === true &&
                   $mail->totalCreditosEstornados === 20;
        });

        Mail::assertQueued(TopAgendaBatchCanceledMail::class, function ($mail) use ($compositorPendente) {
            return (int) $mail->recipient->id === (int) $compositorPendente->id &&
                   count($mail->agendasInfo) === 2 &&
                   $mail->teveEstorno === false &&
                   $mail->totalCreditosEstornados === 0;
        });

        // Garante que não foram enviados e-mails individuais fragmentados
        Mail::assertNotQueued(TopAgendaCanceledMail::class);
    }

    public function test_invitation_mail_renders_pauta_and_white_icon_and_dynamic_deadline(): void
    {
        $gerente = User::factory()->create([
            'nome_artistico' => 'Néthone Carvalho',
        ]);
        $recipient = User::factory()->create([
            'nome_artistico' => 'Fa Mendes',
        ]);
        $project = Project::create([
            'name' => 'TopHitsBrasil',
            'slug' => 'tophitsbrasil-' . uniqid(),
            'active' => true,
        ]);
        $agenda = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 05/05/2027 - 21:15',
            'descricao' => 'Estudem o artista Genivaldo Lacerda.',
            'data' => '2027-05-05',
            'hora' => '21:15:00',
            'data_hora' => Carbon::parse('2027-05-05 21:15:00'),
            'duracao_minutos' => 90,
            'custo_roda_creditos' => 10,
            'custo_guia_estimado' => 150.00,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        $mailable = new TopAgendaInvitationMail(
            agenda: $agenda,
            recipient: $recipient,
            gerente: $gerente,
            acceptUrl: 'https://compositor.top/topagendas/convite/123'
        );

        $rendered = $mailable->render();

        // 1. "Pauta/Tema" foi alterado para somente "Pauta"
        $this->assertStringContainsString('📝 Pauta:', $rendered);
        $this->assertStringNotContainsString('Pauta/Tema', $rendered);

        // 2. O ícone emoji sem contraste foi substituído por ícone em tom branco
        $this->assertStringContainsString('icon-music-white.png', $rendered);
        $this->assertStringNotContainsString('🎶 Convite para Roda de Composição', $rendered);
        $this->assertStringContainsString('Convite para Roda de Composição', $rendered);

        // 3. Prazo regulamentar de antecedência renderizado
        $this->assertStringContainsString('2 dias antes da roda', $rendered);
    }

    public function test_global_setting_manages_cancellation_deadline_days_dynamically(): void
    {
        // Define parâmetro global para 3 dias
        \App\Models\Setting::updateOrCreate(
            ['key' => 'topagenda_prazo_cancelamento_dias'],
            ['system' => 'topagendas', 'value' => '3']
        );
        cache()->flush();

        $this->assertEquals(3, TopAgenda::obterPrazoCancelamentoDias());

        $agenda = new TopAgenda([
            'data_hora' => Carbon::parse('2027-05-05 21:15:00'),
        ]);

        // Prazo limite agora deve ser exatamente 3 dias antes
        $this->assertEquals('2027-05-02 21:15:00', $agenda->prazoLimiteCancelamento()->format('Y-m-d H:i:s'));
        $this->assertEquals(3, $agenda->prazo_cancelamento_dias);

        // Restaura para 2 dias
        \App\Models\Setting::updateOrCreate(
            ['key' => 'topagenda_prazo_cancelamento_dias'],
            ['system' => 'topagendas', 'value' => '2']
        );
        cache()->flush();

        $this->assertEquals(2, TopAgenda::obterPrazoCancelamentoDias());
        $this->assertEquals('2027-05-03 21:15:00', $agenda->prazoLimiteCancelamento()->format('Y-m-d H:i:s'));
    }

    public function test_batch_cancel_deduplicates_agenda_ids_and_index_does_not_duplicate_active_past_agendas(): void
    {
        Mail::fake();

        $gerente = User::factory()->create();
        $gerente->assignRole('compositor');

        $project = Project::create([
            'name' => 'TopHitsBrasil',
            'slug' => 'tophitsbrasil-' . uniqid(),
            'active' => true,
        ]);
        $gerente->projects()->attach($project->id, ['active' => true]);

        // Agenda no passado recente, ainda com status 'agendada'
        $agendaPassadaAtiva = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 18/11/2026 - 21:15',
            'data' => now()->subDay()->format('Y-m-d'),
            'hora' => '21:15:00',
            'data_hora' => now()->subDay()->setTime(21, 15),
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        // Agenda futura
        $agendaFutura = TopAgenda::create([
            'titulo' => 'Rodada de Composição - 02/12/2026 - 21:15',
            'data' => now()->addDays(14)->format('Y-m-d'),
            'hora' => '21:15:00',
            'data_hora' => now()->addDays(14)->setTime(21, 15),
            'status' => TopAgenda::STATUS_AGENDADA,
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        // 1. Verifica no Index que a agenda ativa passada não é duplicada em passadas
        $responseIndex = $this->actingAs($gerente)->get(route('topagendas.index'), [
            'HTTP_X-Requested-With' => 'XMLHttpRequest',
            'Accept' => 'application/json',
        ]);
        $responseIndex->assertOk();
        $data = $responseIndex->json();

        $ativasIds = collect($data['agendas'])->pluck('id')->all();
        $passadasIds = collect($data['passadas'])->pluck('id')->all();

        $this->assertContains($agendaPassadaAtiva->id, $ativasIds);
        $this->assertNotContains($agendaPassadaAtiva->id, $passadasIds, 'Agenda ativa não deve aparecer duplicada na lista de passadas');

        // 2. Envia cancelamento em lote com IDs duplicados [id1, id2, id1]
        $response = $this->actingAs($gerente)->post(route('topagendas.cancelar-lote'), [
            'agenda_ids' => [$agendaPassadaAtiva->id, $agendaFutura->id, $agendaPassadaAtiva->id],
            'motivo' => 'Cancelamento de teste com ids duplicados',
        ]);

        $response->assertSessionHas('success');
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agendaPassadaAtiva->fresh()->status);
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agendaFutura->fresh()->status);
    }
}
