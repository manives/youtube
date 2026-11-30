<?php

namespace Tests\Feature;

use App\Models\Contrato;
use App\Models\LiberacaoPerfil;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LiberacaoPerfilSearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() === 'sqlite') {
            if (!\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
                \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                    $table->id();
                    $table->timestamps();
                });
            }

            for ($i = 1; $i <= 20; $i++) {
                DB::table('pagamentos')->insertOrIgnore([
                    'id' => $i,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function test_can_search_perfil_by_email(): void
    {
        $user = User::factory()->create();

        $perfil1 = new LiberacaoPerfil();
        $perfil1->user_id = $user->id;
        $perfil1->tipo = 'responsavel';
        $perfil1->tipo_pessoa = 'PF';
        $perfil1->nome = 'Carlos Silva';
        $perfil1->email = 'carlos.silva@exemplo.com';
        $perfil1->cpf = '12345678901';
        $perfil1->save();

        $perfil2 = new LiberacaoPerfil();
        $perfil2->user_id = $user->id;
        $perfil2->tipo = 'responsavel';
        $perfil2->tipo_pessoa = 'PJ';
        $perfil2->nome = 'Empresa XPTO';
        $perfil2->nome_fantasia = 'XPTO Soluções';
        $perfil2->email = 'contato@xpto.com.br';
        $perfil2->cnpj = '12345678000199';
        $perfil2->save();

        // Search by email of perfil1
        $response = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=carlos.silva@exemplo.com');
        $response->assertStatus(200);
        $results = $response->json('results');

        $this->assertCount(1, $results);
        $this->assertEquals('Carlos Silva', $results[0]['nome']);
        $this->assertEquals('carlos.silva@exemplo.com', $results[0]['email']);
        $this->assertEquals('carlos.silva@exemplo.com', $results[0]['payload']['email']);

        // Search by partial email (case-insensitive)
        $responsePartial = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=XPTO.COM');
        $responsePartial->assertStatus(200);
        $resultsPartial = $responsePartial->json('results');

        $this->assertCount(1, $resultsPartial);
        $this->assertEquals('XPTO Soluções', $resultsPartial[0]['nome']);
        $this->assertEquals('contato@xpto.com.br', $resultsPartial[0]['email']);

        // Search by document still works
        $responseDoc = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=123.456.789-01');
        $responseDoc->assertStatus(200);
        $this->assertCount(1, $responseDoc->json('results'));
        $this->assertEquals('Carlos Silva', $responseDoc->json('results')[0]['nome']);

        // Search by name still works
        $responseNome = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=Carlos');
        $responseNome->assertStatus(200);
        $this->assertCount(1, $responseNome->json('results'));

        // Another user's search does not return this profile
        $otherUser = User::factory()->create();
        $responseOther = $this->actingAs($otherUser)->getJson('/licenciamento/perfil/buscar?q=carlos.silva');
        $responseOther->assertStatus(200);
        $this->assertCount(0, $responseOther->json('results'));
    }

    public function test_can_search_perfil_with_different_email_formats(): void
    {
        $user = User::factory()->create();

        $perfil = new LiberacaoPerfil();
        $perfil->user_id = $user->id;
        $perfil->tipo = 'responsavel';
        $perfil->tipo_pessoa = 'PF';
        $perfil->nome = 'Beatriz Oliveira';
        $perfil->email = 'Beatriz.Oliveira@Dominio.Com.Br';
        $perfil->cpf = '98765432100';
        $perfil->save();

        // Search with lowercase query
        $response = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=beatriz.oliveira');
        $response->assertStatus(200);
        $this->assertCount(1, $response->json('results'));
        $this->assertEquals('Beatriz Oliveira', $response->json('results')[0]['nome']);

        // Search with domain only
        $responseDomain = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?q=dominio.com');
        $responseDomain->assertStatus(200);
        $this->assertCount(1, $responseDomain->json('results'));
    }

    public function test_artist_search_only_returns_artists_from_contracts_created_by_user(): void
    {
        $user = User::factory()->create([
            'email' => 'compositor@exemplo.com',
        ]);
        $otherUser = User::factory()->create([
            'email' => 'outro@exemplo.com',
        ]);

        // 1. Perfil salvo sem nenhum contrato criado -> NÃO deve aparecer
        $perfilSemContrato = new LiberacaoPerfil();
        $perfilSemContrato->user_id = $user->id;
        $perfilSemContrato->tipo = 'artista';
        $perfilSemContrato->tipo_pessoa = 'PF';
        $perfilSemContrato->nome = 'Artista Sem Contrato';
        $perfilSemContrato->nome_artistico = 'Sem Contrato';
        $perfilSemContrato->cpf = '111.222.333-44';
        $perfilSemContrato->email = 'sem.contrato@exemplo.com';
        $perfilSemContrato->save();

        // 2. Perfil vinculado a pagamento pago, mas ainda SEM contrato gerado -> NÃO deve aparecer
        $perfilSemGeracao = new LiberacaoPerfil();
        $perfilSemGeracao->user_id = $user->id;
        $perfilSemGeracao->tipo = 'artista';
        $perfilSemGeracao->tipo_pessoa = 'PF';
        $perfilSemGeracao->nome = 'Artista Pago Sem Geracao';
        $perfilSemGeracao->cpf = '222.333.444-55';
        $perfilSemGeracao->save();

        $paymentSemContrato = Payment::create([
            'user_id' => $user->id,
            'reference_id' => 'REF-SEM-CONTRATO',
            'order_id' => 'ORD-SEM-CONTRATO',
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'amount' => 100,
            'payment_type' => 'pix',
            'status' => 'PAID',
        ]);
        $paymentSemContrato->artist_perfil_id = $perfilSemGeracao->id;
        $paymentSemContrato->save();

        // 3. Contrato criado pelo usuário (via user_id) com perfil salvo -> DEVE aparecer
        $perfilReinaldo = new LiberacaoPerfil();
        $perfilReinaldo->user_id = $user->id;
        $perfilReinaldo->tipo = 'artista';
        $perfilReinaldo->tipo_pessoa = 'PF';
        $perfilReinaldo->nome = 'Reinaldo Teixeira e Silva';
        $perfilReinaldo->nome_artistico = 'Reinaldo Para-Raio';
        $perfilReinaldo->cpf = '078.785.516-26';
        $perfilReinaldo->email = 'reinaldo@exemplo.com';
        $perfilReinaldo->phone = '5571999998888';
        $perfilReinaldo->save();

        $paymentComContrato = Payment::create([
            'user_id' => $user->id,
            'reference_id' => 'REF-COM-CONTRATO',
            'order_id' => 'ORD-COM-CONTRATO',
            'customer_name' => $user->name,
            'customer_email' => 'email-alternativo@exemplo.com',
            'amount' => 50,
            'payment_type' => 'pix',
            'status' => 'PAID',
        ]);

        $contratoReinaldo = new Contrato();
        $contratoReinaldo->pagamento_id = $paymentComContrato->id;
        $contratoReinaldo->order_id = $paymentComContrato->order_id;
        $contratoReinaldo->titulo = 'Musica Teste 1';
        $contratoReinaldo->cedente_nome = $user->name;
        $contratoReinaldo->artista_nome = 'Reinaldo Teixeira e Silva';
        $contratoReinaldo->artista_cpf = '078.785.516-26';
        $contratoReinaldo->tipo_liberacao = 'exclusiva';
        $contratoReinaldo->percentual = 100;
        $contratoReinaldo->vigencia = 12;
        $contratoReinaldo->arquivo = 'contrato_reinaldo.pdf';
        $contratoReinaldo->is_demo = false;
        $contratoReinaldo->dados_adicionais = [
            'artista' => [
                'nome' => 'Reinaldo Teixeira e Silva',
                'artistico' => 'Reinaldo Para-Raio',
                'cpf' => '078.785.516-26',
                'nascimento' => '20/05/1988',
                'logradouro' => 'Rua das Flores',
                'numero' => '42',
                'bairro' => 'Centro',
                'cidade' => 'Salvador',
                'uf' => 'BA',
                'cep' => '40000-000',
                'email' => 'reinaldo@exemplo.com',
                'telefone' => '5571999998888',
            ],
            'responsavel' => [
                'nome_completo' => 'Maria Responsavel Exclusiva',
                'cpf' => '333.444.555-66',
            ],
        ];
        $contratoReinaldo->save();

        // 4. Contrato criado por créditos (user_id null, customer_email_hash do usuário) SEM perfil salvo -> DEVE aparecer
        $paymentCreditos = Payment::create([
            'reference_id' => 'CRED-TESTE-1',
            'order_id' => 'CRED-TESTE-1',
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'amount' => 0,
            'payment_type' => 'CREDITS',
            'status' => 'PAID',
        ]);

        $contratoLegado = new Contrato();
        $contratoLegado->pagamento_id = $paymentCreditos->id;
        $contratoLegado->order_id = $paymentCreditos->order_id;
        $contratoLegado->titulo = 'Musica Credito';
        $contratoLegado->cedente_nome = $user->name;
        $contratoLegado->artista_nome = 'Artista Legado Sem Perfil';
        $contratoLegado->artista_cpf = '444.555.666-77';
        $contratoLegado->tipo_liberacao = 'exclusiva';
        $contratoLegado->percentual = 100;
        $contratoLegado->vigencia = 12;
        $contratoLegado->arquivo = 'contrato_legado.pdf';
        $contratoLegado->is_demo = false;
        $contratoLegado->dados_adicionais = [
            'artista' => [
                'nome' => 'Artista Legado Sem Perfil',
                'artistico' => 'Legado Show',
                'cpf' => '444.555.666-77',
                'nascimento' => '15/02/1990',
                'email' => 'legado@exemplo.com',
                'telefone' => '71988887777',
                'cidade' => 'Recife',
                'uf' => 'PE',
            ],
        ];
        $contratoLegado->save();

        // 5. Contrato DEMO -> NÃO deve aparecer
        $contratoDemo = new Contrato();
        $contratoDemo->pagamento_id = $paymentComContrato->id;
        $contratoDemo->order_id = $paymentComContrato->order_id;
        $contratoDemo->titulo = 'Musica Demo';
        $contratoDemo->cedente_nome = $user->name;
        $contratoDemo->artista_nome = 'Artista Apenas Demo';
        $contratoDemo->artista_cpf = '555.666.777-88';
        $contratoDemo->tipo_liberacao = 'exclusiva';
        $contratoDemo->percentual = 100;
        $contratoDemo->vigencia = 12;
        $contratoDemo->arquivo = 'contrato_demo.pdf';
        $contratoDemo->is_demo = true;
        $contratoDemo->save();

        // 6. Contrato criado por OUTRO usuário (mesmo tendo $user como cedente) -> NÃO deve aparecer para $user
        $paymentOutro = Payment::create([
            'user_id' => $otherUser->id,
            'reference_id' => 'REF-OUTRO-USER',
            'order_id' => 'ORD-OUTRO-USER',
            'customer_name' => $otherUser->name,
            'customer_email' => $otherUser->email,
            'amount' => 100,
            'payment_type' => 'pix',
            'status' => 'PAID',
        ]);

        $contratoOutro = new Contrato();
        $contratoOutro->pagamento_id = $paymentOutro->id;
        $contratoOutro->order_id = $paymentOutro->order_id;
        $contratoOutro->titulo = 'Musica Outro Usuario';
        $contratoOutro->cedente_nome = $user->name;
        $contratoOutro->cedente_email = $user->email;
        $contratoOutro->artista_nome = 'Artista De Outro Usuario';
        $contratoOutro->artista_cpf = '666.777.888-99';
        $contratoOutro->tipo_liberacao = 'exclusiva';
        $contratoOutro->percentual = 100;
        $contratoOutro->vigencia = 12;
        $contratoOutro->arquivo = 'contrato_outro.pdf';
        $contratoOutro->is_demo = false;
        $contratoOutro->dados_adicionais = [
            'artista' => [
                'nome' => 'Artista De Outro Usuario',
                'cpf' => '666.777.888-99',
            ],
        ];
        $contratoOutro->save();

        // Busca geral de artistas para $user: somente os 2 artistas de contratos reais criados por $user
        $responseAll = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista');
        $responseAll->assertStatus(200);
        $nomes = collect($responseAll->json('results'))->pluck('nome')->all();
        $this->assertEquals(['Artista Legado Sem Perfil', 'Reinaldo Teixeira e Silva'], $nomes);

        // Busca por Reinaldo retorna dados completos, perfil_id vinculado, CPF mascarado e nascimento ISO
        $responseReina = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=reina');
        $responseReina->assertStatus(200);
        $reinaResults = $responseReina->json('results');
        $this->assertCount(1, $reinaResults);
        $this->assertEquals($perfilReinaldo->id, $reinaResults[0]['id']);
        $this->assertEquals($perfilReinaldo->id, $reinaResults[0]['perfil_id']);
        $this->assertEquals('0**.7**.5**-26', $reinaResults[0]['identificacao']);
        $this->assertEquals('1988-05-20', $reinaResults[0]['payload']['data_nascimento']);
        $this->assertEquals('Reinaldo Para-Raio', $reinaResults[0]['payload']['nome_artistico']);

        // Busca por artista legado sem LiberacaoPerfil retorna perfil_id null e dados do contrato
        $responseLegado = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Legado');
        $responseLegado->assertStatus(200);
        $legadoResults = $responseLegado->json('results');
        $this->assertCount(1, $legadoResults);
        $this->assertNull($legadoResults[0]['perfil_id']);
        $this->assertEquals('4**.5**.6**-77', $legadoResults[0]['identificacao']);
        $this->assertEquals('1990-02-15', $legadoResults[0]['payload']['data_nascimento']);
        $this->assertEquals('Legado Show', $legadoResults[0]['payload']['nome_artistico']);

        // Perfil sem contrato, pago sem geração, demo, responsável e de outro usuário NÃO devem aparecer
        $this->assertCount(0, $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Sem Contrato')->json('results'));
        $this->assertCount(0, $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Pago Sem Geracao')->json('results'));
        $this->assertCount(0, $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Apenas Demo')->json('results'));
        $this->assertCount(0, $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Maria Responsavel')->json('results'));
        $this->assertCount(0, $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista&q=Outro Usuario')->json('results'));

        // Para $otherUser, o artista do contrato dele DEVE aparecer e o de $user NÃO
        $responseOther = $this->actingAs($otherUser)->getJson('/licenciamento/perfil/buscar?tipo=artista');
        $responseOther->assertStatus(200);
        $this->assertEquals(['Artista De Outro Usuario'], collect($responseOther->json('results'))->pluck('nome')->all());
    }

    public function test_artist_search_deduplicates_artist_and_ignores_soft_deleted_contracts(): void
    {
        $user = User::factory()->create();

        $payment = Payment::create([
            'user_id' => $user->id,
            'reference_id' => 'REF-DEDUP',
            'order_id' => 'ORD-DEDUP',
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'amount' => 100,
            'payment_type' => 'pix',
            'status' => 'PAID',
        ]);

        // Dois contratos com o mesmo artista (mesmo CPF)
        $c1 = new Contrato();
        $c1->pagamento_id = $payment->id;
        $c1->order_id = $payment->order_id;
        $c1->titulo = 'Obra 1';
        $c1->cedente_nome = $user->name;
        $c1->artista_nome = 'Joao Cantor';
        $c1->artista_cpf = '777.888.999-00';
        $c1->tipo_liberacao = 'exclusiva';
        $c1->percentual = 100;
        $c1->vigencia = 12;
        $c1->arquivo = 'obra1.pdf';
        $c1->is_demo = false;
        $c1->dados_adicionais = [
            'artista' => [
                'nome' => 'Joao Cantor',
                'artistico' => 'Joao Show',
                'cpf' => '777.888.999-00',
                'cidade' => 'Fortaleza',
                'uf' => 'CE',
            ],
        ];
        $c1->save();

        $c2 = new Contrato();
        $c2->pagamento_id = $payment->id;
        $c2->order_id = $payment->order_id;
        $c2->titulo = 'Obra 2';
        $c2->cedente_nome = $user->name;
        $c2->artista_nome = 'Joao Cantor';
        $c2->artista_cpf = '777.888.999-00';
        $c2->tipo_liberacao = 'exclusiva';
        $c2->percentual = 100;
        $c2->vigencia = 12;
        $c2->arquivo = 'obra2.pdf';
        $c2->is_demo = false;
        $c2->dados_adicionais = [
            'artista' => [
                'nome' => 'Joao Cantor',
                'cpf' => '777.888.999-00',
                'email' => 'joao.novo@exemplo.com',
            ],
        ];
        $c2->save();

        // Contrato deletado (soft delete) -> não deve aparecer
        $cDeleted = new Contrato();
        $cDeleted->pagamento_id = $payment->id;
        $cDeleted->order_id = $payment->order_id;
        $cDeleted->titulo = 'Obra Deletada';
        $cDeleted->cedente_nome = $user->name;
        $cDeleted->artista_nome = 'Artista Contrato Deletado';
        $cDeleted->artista_cpf = '888.999.000-11';
        $cDeleted->tipo_liberacao = 'exclusiva';
        $cDeleted->percentual = 100;
        $cDeleted->vigencia = 12;
        $cDeleted->arquivo = 'deletada.pdf';
        $cDeleted->is_demo = false;
        $cDeleted->save();
        $cDeleted->delete();

        $response = $this->actingAs($user)->getJson('/licenciamento/perfil/buscar?tipo=artista');
        $response->assertStatus(200);
        $results = $response->json('results');

        $this->assertCount(1, $results);
        $this->assertEquals('Joao Cantor', $results[0]['nome']);
        $this->assertEquals('joao.novo@exemplo.com', $results[0]['email']);
        $this->assertEquals('Joao Show', $results[0]['payload']['nome_artistico']);
        $this->assertEquals('Fortaleza', $results[0]['payload']['cidade']);
    }
}
