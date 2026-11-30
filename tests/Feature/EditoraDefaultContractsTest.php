<?php

namespace Tests\Feature;

use App\Models\ConsentVersion;
use App\Models\LegalTemplate;
use App\Models\MusicTrack;
use App\Models\Publisher;
use App\Models\PublisherMusicTrack;
use App\Models\Role;
use App\Models\User;
use App\Services\PublisherContractService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EditoraDefaultContractsTest extends TestCase
{
    use RefreshDatabase;

    protected Role $editoraRole;
    protected PublisherContractService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->editoraRole = Role::firstOrCreate(
            ['slug' => 'editora'],
            ['name' => 'Editora', 'description' => 'Perfil Editora', 'active' => true]
        );

        $this->service = app(PublisherContractService::class);

        if (LegalTemplate::where('type', 'like', '%contrato%')->count() === 0) {
            LegalTemplate::create([
                'title' => 'Contrato de Licenciamento Musical (Completo)',
                'context_key' => 'CONTRATO_LICENCIAMENTO_MUSICAL_V1',
                'type' => 'contrato_de_licenciamento_musical',
                'owner_type' => 'plataforma',
                'is_active' => true,
                'content' => '<h3>IDENTIFICAÇÃO DO CEDENTE (COMPOSITOR):</h3><p>{{cedente_nome}}</p><section>{{assinatura_autorizante}}</section>',
            ]);
            LegalTemplate::create([
                'title' => 'Termo de Aceite para Audição Integral de Músicas',
                'context_key' => 'TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'is_active' => true,
                'content' => '<p>Termo de Aceite</p>',
            ]);
            LegalTemplate::create([
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'is_active' => true,
                'content' => '<p>Termo Aditivo Prorrogação</p>',
            ]);
            LegalTemplate::create([
                'title' => 'Termo Aditivo de Conversão de Licenciamento Simples para Licenciamento Exclusivo com Prorrogação de Vigência',
                'context_key' => 'TERMO_ADITIVO_DE_CONVERSAO_DE_LICENCIAMENTO_SIMPLES_PARA_EXCLUSIVO',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'is_active' => true,
                'content' => '<p>Termo Aditivo Conversão</p>',
            ]);
            LegalTemplate::create([
                'title' => 'TERMO ADITIVO DE PRORROGAÇÃO DE LICENCIAMENTO EXCLUSIVO',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_LICENCIAMENTO_EXCLUSIVO',
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'is_active' => true,
                'content' => '<p>Termo Aditivo Exclusivo</p>',
            ]);
        }
    }

    public function test_new_editora_user_role_assignment_automatically_provisions_default_contracts()
    {
        $user = User::factory()->create([
            'email' => 'novissima.editora.' . uniqid() . '@example.com',
            'name' => 'Nova Editora Musical LTDA',
        ]);

        $this->assertEquals(0, ConsentVersion::where('owner_type', 'editora')->where('user_id', $user->id)->count());

        // Atribuir o papel de editora
        $user->assignRole($this->editoraRole->slug);

        $contracts = ConsentVersion::where('owner_type', 'editora')
            ->where('user_id', $user->id)
            ->get();

        $expectedTemplatesCount = LegalTemplate::where('is_active', true)
            ->where(function ($q) {
                $q->where('type', 'like', '%contrato%')->orWhere('type', 'contrato');
            })->count();

        $this->assertGreaterThan(0, $contracts->count());
        $this->assertEquals($expectedTemplatesCount, $contracts->count());

        foreach ($contracts as $contract) {
            $this->assertEquals('contrato', $contract->type);
            $this->assertEquals('editora', $contract->owner_type);
            $this->assertEquals($user->id, $contract->user_id);
            $this->assertEquals('1.0', $contract->version);
            $this->assertNotNull($contract->published_at);
            $this->assertStringContainsString('legal-contract-container', $contract->content_html);
            $this->assertStringContainsString('{{assinatura_autorizante}}', $contract->content_html);
        }
    }

    public function test_visiting_editora_contracts_index_provisions_contracts_if_none_exist()
    {
        $user = User::factory()->create([
            'email' => 'editora.index.' . uniqid() . '@example.com',
            'name' => 'Editora Sem Contratos LTDA',
        ]);

        // Simular que foi vinculado diretamente via banco sem passar pelo assignRole
        \DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $this->editoraRole->id,
            'active' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Garantir que não possui contratos
        ConsentVersion::where('owner_type', 'editora')->where('user_id', $user->id)->forceDelete();
        $this->assertEquals(0, ConsentVersion::where('owner_type', 'editora')->where('user_id', $user->id)->count());

        // Acessar a tela de contratos da editora
        $response = $this->actingAs($user)->get(route('editora.contracts.index'));
        $response->assertStatus(200);

        $countAfter = ConsentVersion::where('owner_type', 'editora')
            ->where('user_id', $user->id)
            ->count();

        $expectedTemplatesCount = LegalTemplate::where('is_active', true)
            ->where(function ($q) {
                $q->where('type', 'like', '%contrato%')->orWhere('type', 'contrato');
            })->count();

        $this->assertEquals($expectedTemplatesCount, $countAfter);
    }

    public function test_provisioning_is_idempotent_and_does_not_duplicate_existing_contracts()
    {
        $user = User::factory()->create([
            'email' => 'editora.idempotent.' . uniqid() . '@example.com',
            'name' => 'Editora Idempotente LTDA',
        ]);

        $firstCount = $this->service->provisionDefaultContractsForEditora($user);
        $this->assertGreaterThan(0, $firstCount);

        $totalAfterFirst = ConsentVersion::where('owner_type', 'editora')->where('user_id', $user->id)->count();

        // Segunda execução
        $secondCount = $this->service->provisionDefaultContractsForEditora($user);
        $this->assertEquals(0, $secondCount);

        $totalAfterSecond = ConsentVersion::where('owner_type', 'editora')->where('user_id', $user->id)->count();
        $this->assertEquals($totalAfterFirst, $totalAfterSecond);
    }

    public function test_check_composer_track_publisher_provisions_contracts_and_marks_ready()
    {
        $composer = User::factory()->create();
        $editoraUser = User::factory()->create([
            'name' => 'Editora Som Maior',
            'email' => 'som.maior.' . uniqid() . '@example.com',
        ]);
        $editoraUser->roles()->attach($this->editoraRole->id);

        // Limpar contratos para simular que ainda não haviam sido provisionados
        ConsentVersion::where('owner_type', 'editora')->where('user_id', $editoraUser->id)->forceDelete();
        $this->assertEquals(0, ConsentVersion::where('owner_type', 'editora')->where('user_id', $editoraUser->id)->count());

        $track = MusicTrack::create([
            'uploaded_by' => $composer->id,
            'title' => 'Hit de Verão',
            'is_active' => true,
            'status' => 'published',
        ]);

        $publisher = Publisher::create([
            'user_id' => $composer->id,
            'publisher_user_id' => $editoraUser->id,
            'name' => 'Editora Som Maior',
            'email' => $editoraUser->email,
            'statement_frequency' => 'monthly',
            'is_active' => true,
            'status' => 'accepted',
        ]);

        PublisherMusicTrack::create([
            'music_track_id' => $track->id,
            'publisher_id' => $publisher->id,
            'user_id' => $composer->id,
            'publisher_share' => 100.00,
            'status' => 'accepted',
        ]);

        $result = $this->service->checkComposerTrackPublisher($track->id, $composer->id);

        $this->assertTrue($result['is_managed']);
        $this->assertTrue($result['has_ready_contract']);
        $this->assertNotNull($result['contract_version']);
        $this->assertEquals('1.0', $result['contract_version']->version);
        $this->assertEquals($editoraUser->id, $result['contract_version']->user_id);
    }
}
