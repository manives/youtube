<?php

namespace Tests\Unit;

use Tests\TestCase;
use App\Models\User;
use App\Models\Project;
use App\Models\TopAgenda;
use App\Models\TopAgendaParticipante;
use App\Models\TopAgendaLog;
use Illuminate\Foundation\Testing\RefreshDatabase;

class TopAgendaModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_top_agenda_creation_and_relations(): void
    {
        $gerente = User::factory()->create();
        $project = Project::create([
            'name' => 'Projeto Eu + Um',
            'slug' => 'eu-mais-um-' . uniqid(),
            'active' => true,
        ]);

        $agenda = TopAgenda::create([
            'titulo' => 'Roda de Composição Sertanejo Hits',
            'descricao' => 'Sessão colaborativa para criação de refrão',
            'data' => now()->addDays(2)->format('Y-m-d'),
            'hora' => '15:00:00',
            'data_hora' => now()->addDays(2)->setTime(15, 0),
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
            'is_public' => true,
        ]);

        $this->assertEquals('agendada', $agenda->status);
        $this->assertTrue($agenda->is_futura);
        $this->assertEquals($gerente->id, $agenda->gerente->id);
        $this->assertEquals($project->id, $agenda->projeto->id);
    }

    public function test_active_users_business_rules_on_cancel_and_reschedule(): void
    {
        $gerente = User::factory()->create();
        $p1 = User::factory()->create(); // ativo/aceito
        $p2 = User::factory()->create(); // pendente (não respondeu ainda)
        $p3 = User::factory()->create(); // declinado
        $p4 = User::factory()->create(); // removido

        $project = Project::create([
            'name' => 'Projeto Colaborativo',
            'slug' => 'proj-' . uniqid(),
            'active' => true,
        ]);

        $agenda = TopAgenda::create([
            'titulo' => 'Sessão TopRodas',
            'data' => now()->addDays(3)->format('Y-m-d'),
            'hora' => '14:00:00',
            'data_hora' => now()->addDays(3)->setTime(14, 0),
            'gerente_id' => $gerente->id,
            'project_id' => $project->id,
        ]);

        // Adiciona os participantes
        $agenda->adicionarParticipante($p1->id);
        $agenda->aceitarParticipacao($p1->id);

        $agenda->adicionarParticipante($p2->id); // permanece pendente

        $agenda->adicionarParticipante($p3->id);
        $agenda->declinarParticipacao($p3->id, 'Impossibilitado na data');

        $agenda->adicionarParticipante($p4->id);
        $agenda->removerParticipante($p4->id, $gerente->id, 'Removido pelo gerente');

        // Testar regra de usuários ativos:
        // Usuários ativos são aqueles que NÃO foram removidos e NEM declinaram (ou seja, p1 e p2)
        $this->assertTrue($agenda->isUsuarioAtivo($p1->id));
        $this->assertTrue($agenda->isUsuarioAtivo($p2->id));
        $this->assertFalse($agenda->isUsuarioAtivo($p3->id));
        $this->assertFalse($agenda->isUsuarioAtivo($p4->id));

        // Regra de Remarcação: apenas usuários ativos são notificáveis
        $notificaveisRemarcacao = $agenda->getUsuariosNotificaveisRemarcacao()->pluck('id')->sort()->values();
        $esperadosRemarcacao = collect([$p1->id, $p2->id])->sort()->values();
        $this->assertEquals($esperadosRemarcacao->toArray(), $notificaveisRemarcacao->toArray());

        // Remarca a agenda
        $novaData = now()->addDays(5)->format('Y-m-d');
        $agenda->remarcar($novaData, '16:00:00', $gerente->id, 'Ajuste de agenda');
        $this->assertEquals(TopAgenda::STATUS_REMARCADA, $agenda->fresh()->status);

        // Regra de Cancelamento: TODOS os usuários vinculados (p1, p2, p3, p4) devem ser notificados
        $notificaveisCancelamento = $agenda->getUsuariosNotificaveisCancelamento()->pluck('id')->sort()->values();
        $esperadosCancelamento = collect([$p1->id, $p2->id, $p3->id, $p4->id])->sort()->values();
        $this->assertEquals($esperadosCancelamento->toArray(), $notificaveisCancelamento->toArray());

        // Cancela a agenda
        $agenda->cancelar('Imprevisto do gerente', $gerente->id);
        $this->assertEquals(TopAgenda::STATUS_CANCELADA, $agenda->fresh()->status);
        $this->assertNotNull($agenda->fresh()->cancelado_em);

        // Verifica se os logs foram registrados
        $logs = $agenda->logs()->pluck('acao');
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_CONVITE));
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_ACEITE));
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_DECLINO));
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_REMOCAO));
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_REMARCACAO));
        $this->assertTrue($logs->contains(TopAgendaLog::ACAO_CANCELAMENTO));
    }
}
