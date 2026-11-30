<?php

namespace Tests\Feature;

use App\Mail\AssinaturaDigitalCodeMail;
use App\Models\Contrato;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContractSingleAndOtpRuleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (!\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
            \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }

        for ($i = 1; $i <= 10; $i++) {
            \Illuminate\Support\Facades\DB::table('pagamentos')->insertOrIgnore([
                'id' => $i,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function test_get_emails_para_assinatura_includes_copy_for_manoel_when_generating_for_others()
    {
        // 1. Create Manoel user
        $manoel = User::factory()->create([
            'email' => 'manoel.informatica@gmail.com',
            'name' => 'Manoel Carvalho'
        ]);

        // 2. Create a payment
        $payment = Payment::create([
            'order_id' => 'TEST-ORD-1',
            'reference_id' => 'TEST-ORD-1',
            'customer_name' => 'Comprador Teste',
            'customer_email' => 'comprador@teste.com',
            'amount' => 100,
            'status' => 'PAID',
            'payment_type' => 'CREDITS',
        ]);

        // 3. Create a contract for Karine
        $contrato = Contrato::create([
            'order_id' => $payment->order_id,
            'titulo' => 'Música Teste',
            'tipo_liberacao' => 'simples',
            'percentual' => '100.00',
            'vigencia' => 12,
            'arquivo' => 'contrato.pdf',
            'cedente_nome' => 'Karine Azevedo',
            'cedente_email' => 'karine@teste.com',
            'artista_nome' => 'Artista Teste',
            'dados_adicionais' => [
                'cedente' => [
                    'nome' => 'Karine Azevedo',
                    'email' => 'karine@teste.com'
                ]
            ]
        ]);

        // Log in as Manoel
        Auth::login($manoel);

        $emails = $payment->getEmailsParaAssinatura();

        // Must include Karine AND copy to Manoel
        $this->assertContains('karine@teste.com', $emails);
        $this->assertContains('manoel.informatica@gmail.com', $emails);
        $this->assertCount(2, $emails);
    }

    public function test_get_emails_para_assinatura_does_not_include_manoel_copy_when_another_user_is_logged_in()
    {
        // 1. Create regular user
        $regularUser = User::factory()->create([
            'email' => 'outro.usuario@gmail.com',
            'name' => 'Outro Usuário'
        ]);

        // 2. Create payment
        $payment = Payment::create([
            'order_id' => 'TEST-ORD-2',
            'reference_id' => 'TEST-ORD-2',
            'customer_name' => 'Comprador Teste',
            'customer_email' => 'comprador@teste.com',
            'amount' => 100,
            'status' => 'PAID',
            'payment_type' => 'CREDITS',
        ]);

        // 3. Create contract for Karine
        $contrato = Contrato::create([
            'order_id' => $payment->order_id,
            'titulo' => 'Música Teste',
            'tipo_liberacao' => 'simples',
            'percentual' => '100.00',
            'vigencia' => 12,
            'arquivo' => 'contrato.pdf',
            'cedente_nome' => 'Karine Azevedo',
            'cedente_email' => 'karine@teste.com',
            'artista_nome' => 'Artista Teste',
            'dados_adicionais' => [
                'cedente' => [
                    'nome' => 'Karine Azevedo',
                    'email' => 'karine@teste.com'
                ]
            ]
        ]);

        // Log in as regular user
        Auth::login($regularUser);

        $emails = $payment->getEmailsParaAssinatura();

        // Must include ONLY Karine
        $this->assertContains('karine@teste.com', $emails);
        $this->assertNotContains('manoel.informatica@gmail.com', $emails);
        $this->assertCount(1, $emails);
    }

    public function test_get_emails_para_assinatura_does_not_duplicate_when_manoel_is_cedente()
    {
        $manoel = User::factory()->create([
            'email' => 'manoel.informatica@gmail.com',
            'name' => 'Manoel Carvalho'
        ]);

        $payment = Payment::create([
            'order_id' => 'TEST-ORD-3',
            'reference_id' => 'TEST-ORD-3',
            'customer_name' => 'Comprador Teste',
            'customer_email' => 'comprador@teste.com',
            'amount' => 100,
            'status' => 'PAID',
            'payment_type' => 'CREDITS',
        ]);

        $contrato = Contrato::create([
            'order_id' => $payment->order_id,
            'titulo' => 'Música Teste',
            'tipo_liberacao' => 'simples',
            'percentual' => '100.00',
            'vigencia' => 12,
            'arquivo' => 'contrato.pdf',
            'cedente_nome' => 'Manoel Carvalho',
            'cedente_email' => 'manoel.informatica@gmail.com',
            'artista_nome' => 'Artista Teste',
            'dados_adicionais' => [
                'cedente' => [
                    'nome' => 'Manoel Carvalho',
                    'email' => 'manoel.informatica@gmail.com'
                ]
            ]
        ]);

        Auth::login($manoel);

        $emails = $payment->getEmailsParaAssinatura();

        $this->assertContains('manoel.informatica@gmail.com', $emails);
        $this->assertCount(1, $emails);
    }

    public function test_otp_code_is_123456_only_when_manoel_generates_for_himself()
    {
        $manoel = User::factory()->create([
            'email' => 'manoel.informatica@gmail.com',
            'name' => 'Manoel Carvalho'
        ]);

        $otherUser = User::factory()->create([
            'email' => 'outro@teste.com',
            'name' => 'Outro Usuário'
        ]);

        // Helper function mimicking the controller logic
        $generateCode = function($currentUser, $cedenteEmail) {
            $hasSignature = true;
            $validationCode = null;
            if ($hasSignature) {
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array(strtolower(trim($cedenteEmail)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && $isForSelf) {
                    $validationCode = '123456';
                } else {
                    $validationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                }
            }
            return $validationCode;
        };

        // 1. Manoel generating for himself -> 123456
        $codeForSelf = $generateCode($manoel, 'manoel.informatica@gmail.com');
        $this->assertEquals('123456', $codeForSelf);

        // 2. Manoel generating for Karine -> random 6 digits (NOT 123456)
        $codeForKarine = $generateCode($manoel, 'karine@teste.com');
        $this->assertNotEquals('123456', $codeForKarine);
        $this->assertMatchesRegularExpression('/^\d{6}$/', $codeForKarine);

        // 3. Other user generating for himself -> random 6 digits (NOT 123456)
        $codeOther = $generateCode($otherUser, 'outro@teste.com');
        $this->assertNotEquals('123456', $codeOther);
        $this->assertMatchesRegularExpression('/^\d{6}$/', $codeOther);
    }

    protected function makeLiberaFacilPayload(array $overrides = []): array
    {
        return array_merge([
            'system' => 'liberafacil',
            'nome' => 'Karine Azevedo',
            'artistico' => 'Karine',
            'cpf' => '12345678901',
            'logradouro' => 'Rua das Flores',
            'numero' => '100',
            'bairro' => 'Centro',
            'cidade' => 'Salvador',
            'uf' => 'BA',
            'cep' => '40000-000',
            'email' => 'karine@teste.com',
            'telefone' => '71999999999',
            'artistaCompleto' => 'Artista Principal Teste',
            'artistaNome' => 'Artista Teste',
            'artistaCpf' => '98765432100',
            'artistaNascimento' => '1990-01-01',
            'artistaEndereco' => 'Av Central',
            'artistaNumero' => '200',
            'artistaComplemento' => '',
            'artistaBairro' => 'Pituba',
            'artistaCidade' => 'Salvador',
            'artistaUf' => 'BA',
            'artistaCep' => '41810-000',
            'artistaEmail' => 'artista@teste.com',
            'artistaTelefone' => '71988888888',
            'artistaEResponsavel' => 'true',
            'tituloMusica' => 'Música de Teste OTP',
            'tipoLiberacao' => 'simples',
            'formatoDisponibilidade' => 'Todos (físicos e digitais)',
            'vigenciaLiberacao' => 12,
            'percentualCedido' => 100,
            'letraMusica' => "Linha 1 da música\nLinha 2 da música",
            'assinatura_digital' => true,
            'compositores' => json_encode([
                ['nome' => 'Karine Azevedo', 'percentual' => '100'],
            ]),
            'clausulas' => json_encode([]),
        ], $overrides);
    }

    public function test_liberafacil_contract_generation_sends_otp_without_formal_acceptance_block()
    {
        Mail::fake();

        $manoel = User::factory()->create([
            'email' => 'manoel.informatica@gmail.com',
            'name' => 'Manoel Carvalho',
            'credits' => 20,
        ]);

        $response = $this->actingAs($manoel)
            ->postJson('/licenciamento/gerar-com-creditos', $this->makeLiberaFacilPayload());

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'contracts_count' => 1,
            ]);

        $sentCodes = [];
        Mail::assertSent(AssinaturaDigitalCodeMail::class, function ($mail) use (&$sentCodes) {
            if ($mail->hasTo('karine@teste.com')) {
                $sentCodes['karine'] = $mail->plainCode;
                return true;
            }
            return false;
        });

        Mail::assertSent(AssinaturaDigitalCodeMail::class, function ($mail) use (&$sentCodes) {
            if ($mail->hasTo('manoel.informatica@gmail.com')) {
                $sentCodes['manoel'] = $mail->plainCode;
                return true;
            }
            return false;
        });

        $this->assertArrayHasKey('karine', $sentCodes);
        $this->assertArrayHasKey('manoel', $sentCodes);
        $this->assertEquals($sentCodes['karine'], $sentCodes['manoel']);
        $this->assertMatchesRegularExpression('/^\d{6}$/', $sentCodes['karine']);
        $this->assertNotEquals('123456', $sentCodes['karine']);
        $this->assertLessThan(20, $manoel->fresh()->credits);
    }

    public function test_liberafacil_contract_generation_for_manoel_himself_sends_123456_otp()
    {
        Mail::fake();

        $manoel = User::factory()->create([
            'email' => 'manoel.informatica@gmail.com',
            'name' => 'Manoel Carvalho',
            'credits' => 20,
        ]);

        $response = $this->actingAs($manoel)
            ->postJson('/licenciamento/gerar-com-creditos', $this->makeLiberaFacilPayload([
                'nome' => 'Manoel Carvalho',
                'artistico' => 'Manoel',
                'email' => 'manoel.informatica@gmail.com',
                'compositores' => json_encode([
                    ['nome' => 'Manoel Carvalho', 'percentual' => '100'],
                ]),
            ]));

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        Mail::assertSent(AssinaturaDigitalCodeMail::class, function ($mail) {
            return $mail->hasTo('manoel.informatica@gmail.com') && $mail->plainCode === '123456';
        });
    }

    public function test_liberafacil_with_stale_cred_order_id_still_sends_otp_and_debits_credits()
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'compositor@teste.com',
            'name' => 'Compositor Teste',
            'credits' => 20,
        ]);

        $response = $this->actingAs($user)
            ->postJson('/licenciamento/gerar-com-creditos', $this->makeLiberaFacilPayload([
                'payment_id' => 'CRED-STALEORDER-1700000000',
                'nome' => 'Compositor Teste',
                'artistico' => 'Comp Teste',
                'email' => 'compositor@teste.com',
            ]));

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        Mail::assertSent(AssinaturaDigitalCodeMail::class, function ($mail) {
            return $mail->hasTo('compositor@teste.com')
                && preg_match('/^\d{6}$/', $mail->plainCode) === 1;
        });

        $this->assertLessThan(20, $user->fresh()->credits);
    }

    public function test_existing_marketplace_licensing_payment_still_requires_formal_acceptance()
    {
        Mail::fake();

        $buyer = User::factory()->create([
            'email' => 'comprador@teste.com',
            'name' => 'Comprador Licença',
            'credits' => 20,
        ]);

        $payment = Payment::create([
            'user_id' => $buyer->id,
            'order_id' => 'LICENSE-BATCH-TEST-1',
            'reference_id' => 'LICENSE-BATCH-TEST-1',
            'customer_name' => $buyer->name,
            'customer_email' => $buyer->email,
            'amount' => 500,
            'status' => 'PAID',
            'payment_type' => 'pix',
        ]);

        $payload = $this->makeLiberaFacilPayload([
            'payment_id' => $payment->id,
        ]);
        unset($payload['system']);

        $response = $this->actingAs($buyer)
            ->postJson('/licenciamento/gerar-com-creditos', $payload);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
            ]);

        $this->assertStringContainsString('Geração bloqueada:', $response->json('message'));
        Mail::assertNothingSent();
    }
}
