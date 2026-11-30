<?php

namespace Tests\Feature;

use App\Models\ComposerAuthorization;
use App\Models\CreditPayment;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\Participante;
use App\Models\Payment;
use App\Models\RifaPayment;
use App\Models\Role;
use App\Models\User;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class LgpdSecurityRemediationTest extends TestCase
{
    use RefreshDatabase;

    protected EncryptedDocumentService $documentService;
    protected array $createdFiles = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->documentService = app(EncryptedDocumentService::class);

        // Garantir diretórios privados de teste
        $dirs = [
            storage_path('app/private/authorizations'),
            storage_path('app/private/saques/comprovantes'),
            storage_path('app/private/statements'),
        ];
        foreach ($dirs as $dir) {
            if (!file_exists($dir)) {
                mkdir($dir, 0755, true);
            }
        }

        // Compatibilidade SQLite em testes para FK pagamentos herdada em contratos se necessário
        if (DB::getDriverName() === 'sqlite' && !Schema::hasTable('pagamentos')) {
            Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }
    }

    protected function tearDown(): void
    {
        foreach ($this->createdFiles as $file) {
            if (file_exists($file)) {
                @unlink($file);
            }
        }
        parent::tearDown();
    }

    protected function registerTestFile(string $path): string
    {
        $this->createdFiles[] = $path;
        return $path;
    }

    protected function createAdminUser(): User
    {
        $admin = User::factory()->create();
        $adminRole = Role::firstOrCreate(
            ['slug' => 'super-admin'],
            ['name' => 'Super Admin', 'active' => true]
        );

        DB::table('user_role')->insert([
            'user_id' => $admin->id,
            'role_id' => $adminRole->id,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $admin;
    }

    public function test_participante_encrypts_cpf_and_phone_and_generates_hashes(): void
    {
        $cpf = '123.456.789-00';
        $telefone = '11999998888';
        $email = 'participante.teste@compositortop.com';

        $participante = Participante::create([
            'nome' => 'Participante Seguro',
            'cpf' => $cpf,
            'email' => $email,
            'telefone' => $telefone,
            'telefone_ddi' => '55',
            'senha' => bcrypt('password123'),
            'total_bilhetes' => 1,
            'aceitou_termos' => true,
        ]);

        // 1. Verificar diretamente no banco de dados bruto (raw SQL)
        $raw = DB::table('participantes')->where('id', $participante->id)->first();

        // O CPF e o telefone brutos NÃO podem ser texto plano
        $this->assertNotEquals($cpf, $raw->cpf);
        $this->assertNotEquals('12345678900', $raw->cpf);
        $this->assertNotEquals($telefone, $raw->telefone);

        // Os hashes SHA-256 devem ter sido calculados e indexados
        $expectedCpfHash = hash('sha256', '12345678900');
        $expectedPhoneHash = hash('sha256', '11999998888');
        $expectedEmailHash = hash('sha256', strtolower(trim($email)));

        $this->assertEquals($expectedCpfHash, $raw->cpf_hash);
        $this->assertEquals($expectedPhoneHash, $raw->telefone_hash);
        $this->assertEquals($expectedEmailHash, $raw->email_hash);

        // 2. Acesso via Model deve descriptografar transparentemente
        $fresh = Participante::find($participante->id);
        $this->assertEquals($cpf, $fresh->cpf);
        $this->assertEquals($telefone, $fresh->telefone);
        $this->assertEquals('55', $fresh->telefone_ddi);

        // 3. Localização rápida via Blind Index Hash
        $foundByCpf1 = Participante::findByCpf('12345678900');
        $this->assertNotNull($foundByCpf1);
        $this->assertEquals($participante->id, $foundByCpf1->id);

        $foundByCpf2 = Participante::findByCpf('123.456.789-00');
        $this->assertNotNull($foundByCpf2);
        $this->assertEquals($participante->id, $foundByCpf2->id);

        $foundByPhone = Participante::findByTelefone('(11) 99999-8888', '55');
        $this->assertNotNull($foundByPhone);
        $this->assertEquals($participante->id, $foundByPhone->id);

        $foundByEmail = Participante::findByEmail('PARTICIPANTE.TESTE@COMPOSITORTOP.COM');
        $this->assertNotNull($foundByEmail);
        $this->assertEquals($participante->id, $foundByEmail->id);
    }

    public function test_payment_models_sanitize_tax_id_and_cpf_in_payment_data(): void
    {
        $rawPayload = [
            'id' => 'PAY-123456',
            'status' => 'PAID',
            'customer' => [
                'name' => 'Maria Silva',
                'tax_id' => '12345678909',
                'email' => 'maria@example.com',
            ],
            'qr_codes' => [
                [
                    'amount' => 5000,
                    'holder' => [
                        'tax_id' => '98765432100',
                    ],
                ],
            ],
        ];

        // 1. Payment padrão
        $payment = Payment::create([
            'reference_id' => 'REF_' . Str::random(10),
            'amount' => 50.00,
            'net_amount' => 48.00,
            'fee_amount' => 2.00,
            'payment_type' => 'plan_subscription',
            'status' => 'PAID',
            'payment_method' => 'pix',
            'customer_name' => 'Maria Silva',
            'customer_email' => 'maria@example.com',
            'customer_cpf' => '12345678909',
            'payment_data' => $rawPayload,
        ]);

        $rawJson = DB::table('payments')->where('id', $payment->id)->value('payment_data');
        $this->assertStringNotContainsString('12345678909', $rawJson);
        $this->assertStringNotContainsString('98765432100', $rawJson);
        $this->assertStringContainsString('***', $rawJson);

        // 2. RifaPayment
        $rifa = \App\Models\Rifa::create([
            'slug' => 'rifa-teste-' . Str::random(5),
            'titulo' => 'Rifa Teste',
            'premio' => 'Guitarra',
            'valor_numero' => 10.00,
            'total_numeros' => 100,
            'numeros_disponiveis' => 100,
            'data_inicio' => now(),
            'data_fim' => now()->addDays(10),
            'data_sorteio' => now()->addDays(11),
            'concurso_loteria' => '1234',
            'status' => 'ativa',
        ]);

        $rifaPartId = DB::table('rifa_participantes')->insertGetId([
            'rifa_id' => $rifa->id,
            'nome' => 'Maria Silva',
            'email' => 'maria@example.com',
            'telefone' => '11999999999',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $rifaPayment = RifaPayment::create([
            'reference_id' => 'RIFA_' . Str::random(10),
            'rifa_id' => $rifa->id,
            'participante_id' => $rifaPartId,
            'numeros_selecionados' => [1, 2],
            'customer_name' => 'Maria Silva',
            'customer_email' => 'maria@example.com',
            'customer_cpf' => '12345678909',
            'amount' => 25.00,
            'status' => 'PAID',
            'payment_method' => 'pix',
            'payment_data' => $rawPayload,
        ]);

        $rawRifaJson = DB::table('rifa_payments')->where('id', $rifaPayment->id)->value('payment_data');
        $this->assertStringNotContainsString('12345678909', $rawRifaJson);
        $this->assertStringContainsString('***', $rawRifaJson);

        // 3. CreditPayment
        $user = User::factory()->create();
        $creditPayment = CreditPayment::create([
            'user_id' => $user->id,
            'reference_id' => 'CREDIT_' . Str::random(10),
            'amount' => 100.00,
            'credits' => 10,
            'status' => 'PAID',
            'payment_method' => 'pix',
            'payment_data' => $rawPayload,
        ]);

        $rawCreditJson = DB::table('credit_payments')->where('id', $creditPayment->id)->value('payment_data');
        $this->assertStringNotContainsString('12345678909', $rawCreditJson);
        $this->assertStringContainsString('***', $rawCreditJson);
    }

    public function test_composer_authorization_pdf_access_control(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $admin = $this->createAdminUser();

        // Criar arquivo PDF encriptado de teste
        $encPath = $this->registerTestFile(storage_path('app/private/authorizations/auth_secure_test.pdf.enc'));
        $pdfContent = "%PDF-1.4 Autorizacao de Mandato de Compositor Confidencial";
        $this->documentService->encryptRawString($pdfContent, $encPath);

        $auth = ComposerAuthorization::create([
            'user_id' => $owner->id,
            'term_content' => 'Termo de Mandato de Representação',
            'pdf_path' => 'authorizations/auth_secure_test.pdf',
            'verified_at' => now(),
            'term_version' => '1.0',
        ]);

        // 1. Visitante não autenticado -> redirecionamento para login
        $response = $this->get(route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]));
        $response->assertRedirect('/login');

        // 2. Outro usuário autenticado -> 403 Proibido
        $response = $this->actingAs($otherUser)->get(route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]));
        $response->assertStatus(403);

        // 3. Usuário dono da autorização -> 200 OK com streaming do PDF descriptografado
        $response = $this->actingAs($owner)->get(route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]));
        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringContainsString('private', (string) $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
        $this->assertEquals($pdfContent, $response->streamedContent());

        // 4. Administrador da plataforma -> 200 OK
        $response = $this->actingAs($admin)->get(route('dashboard.composer.auth.pdf', ['auth_id' => $auth->id]));
        $response->assertStatus(200);
        $this->assertEquals($pdfContent, $response->streamedContent());
    }

    public function test_withdrawal_proof_access_control(): void
    {
        $user = User::factory()->create();
        $admin = $this->createAdminUser();

        // Criar arquivo de comprovante bancário no disco privado
        $proofPath = $this->registerTestFile(storage_path('app/private/saques/comprovantes/proof_secure_test.pdf'));
        $proofContent = "%PDF-1.4 Comprovante Bancario Confidencial TED/PIX";
        $this->documentService->encryptRawString($proofContent, $proofPath);

        // Criar estrutura de carteira, evento e transação
        $wallet = Wallet::firstOrCreate(
            ['user_id' => $user->id],
            ['balance' => 500.00, 'currency' => 'BRL']
        );

        $event = FinancialEvent::create([
            'event_type' => 'withdrawal_requested',
            'idempotency_key' => 'withdrawal_req_' . Str::uuid(),
            'correlation_id' => (string) Str::uuid(),
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => [
                'proof_path' => 'saques/comprovantes/proof_secure_test.pdf',
            ],
        ]);

        $journal = LedgerJournalEntry::create([
            'journal_uuid' => (string) Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'withdrawal_requested',
            'journal_type' => 'withdrawal_payout',
            'total_debit' => 150.00,
            'total_credit' => 150.00,
            'status' => 'pending',
        ]);

        DB::table('ledger_accounts')->insertOrIgnore([
            'code' => 'USER_AVAILABLE',
            'name' => 'Saldo Disponível',
            'type' => 'liability',
            'nature' => 'credit',
            'is_active' => true,
        ]);

        $txn = WalletTransaction::create([
            'transaction_uuid' => (string) Str::uuid(),
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $journal->id,
            'created_by_event_id' => $event->id,
            'amount' => '150.00',
            'balance_after' => '350.00',
            'ledger_sequence' => 1,
            'ledger_account' => 'USER_AVAILABLE',
            'ledger_hash' => hash('sha256', Str::random(32)),
            'debit_credit_type' => 'debit',
            'transaction_type' => 'withdrawal_requested',
            'status' => 'pending',
        ]);

        // 1. Visitante não autenticado -> redirecionado / negado
        $response = $this->get(route('admin.financeiro.saques.comprovante', ['id' => $txn->id]));
        $this->assertTrue(in_array($response->status(), [302, 401, 403]));

        // 2. Usuário normal autenticado -> 403 Proibido
        $response = $this->actingAs($user)->get(route('admin.financeiro.saques.comprovante', ['id' => $txn->id]));
        $response->assertStatus(403);

        // 3. Super Administrador autenticado -> 200 OK
        $response = $this->actingAs($admin)->get(route('admin.financeiro.saques.comprovante', ['id' => $txn->id]));
        $response->assertStatus(200);
        $this->assertEquals($proofContent, $response->streamedContent());
    }

    public function test_artisan_remediation_commands_execute_cleanly(): void
    {
        $this->artisan('storage:privatize-sensitive-documents --dry-run')
            ->assertExitCode(0);

        $this->artisan('payments:sanitize-sensitive-data --dry-run')
            ->assertExitCode(0);

        $this->artisan('participantes:encrypt --dry-run')
            ->assertExitCode(0);
    }
}
