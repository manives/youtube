<?php

namespace Tests\Feature\Financial;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\MusicTrack;
use App\Models\Payment;
use App\Models\Financial\Invoice;
use App\Models\Financial\InvoiceCharge;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Services\Financial\InvoiceService;

class InvoiceAndFutureChargesTest extends TestCase
{
    use RefreshDatabase;

    protected InvoiceService $invoiceService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->invoiceService = app(InvoiceService::class);

        // Plano de Contas exigido pelo Ledger
        DB::table('ledger_accounts')->delete();
        $accounts = [
            ['code' => 'PLATFORM_REVENUE', 'name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit'],
            ['code' => 'USER_AVAILABLE', 'name' => 'User Available', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_PENDING', 'name' => 'User Pending', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_BLOCKED', 'name' => 'User Blocked', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'GATEWAY_CLEARING', 'name' => 'Gateway Clearing', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'AUTHOR_PAYABLE', 'name' => 'Authors Royalties Payable', 'type' => 'liability', 'nature' => 'credit'],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->insert(array_merge($acc, ['created_at' => now()]));
        }
    }

    private function createAdminUser(): User
    {
        $user = User::factory()->create();
        $adminRole = DB::table('roles')->where('slug', 'admin')->first();
        if (!$adminRole) {
            $adminRoleId = DB::table('roles')->insertGetId([
                'name' => 'Admin',
                'slug' => 'admin',
                'active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $adminRoleId = $adminRole->id;
        }

        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $adminRoleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    private function createComposerUser(string $initialBalance = '100.00000000'): User
    {
        $user = User::factory()->create();
        $compRole = DB::table('roles')->where('slug', 'compositor')->first();
        if (!$compRole) {
            $compRoleId = DB::table('roles')->insertGetId([
                'name' => 'Compositor',
                'slug' => 'compositor',
                'active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $compRoleId = $compRole->id;
        }

        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $compRoleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Wallet::create([
            'user_id' => $user->id,
            'available_balance' => $initialBalance,
            'pending_balance' => '0.00000000',
            'blocked_balance' => '0.00000000',
            'accounting_balance' => $initialBalance,
            'optimistic_version' => 0,
            'balance_version' => 0,
        ]);

        return $user;
    }

    private function createMusicTrackWithComposers(User $uploader, array $otherComposers = []): MusicTrack
    {
        $track = MusicTrack::create([
            'title' => 'Música Teste Guia',
            'uploaded_by' => $uploader->id,
            'status' => 'active',
            'is_active' => true,
            'audio_file' => 'test.mp3',
        ]);

        $allComposers = array_merge([$uploader], $otherComposers);
        $syncData = [];
        $sharePerComp = round(100 / count($allComposers), 2);
        foreach ($allComposers as $comp) {
            $syncData[$comp->id] = ['share' => $sharePerComp, 'role' => 'Compositor'];
        }
        $track->composersPivot()->sync($syncData);

        return $track;
    }

    /**
     * CENÁRIO 1: Fatura imediata gera lançamento no livro-caixa imediatamente.
     */
    public function test_immediate_invoice_generates_ledger_entry_immediately()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('100.00000000');
        $composerB = $this->createComposerUser('100.00000000');

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção Imediata Guia Sertanejo',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'immediate',
            'music_track_id' => $track->id,
        ], $admin);

        $this->assertEquals('effective', $invoice->status);
        $this->assertNotNull($invoice->effective_date);

        // Ambas as carteiras debitadas em 50.00 cada
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $walletB = Wallet::where('user_id', $composerB->id)->first();

        $this->assertEquals(0, bccomp('50.00000000', $walletA->available_balance, 2));
        $this->assertEquals(0, bccomp('50.00000000', $walletB->available_balance, 2));

        // Transações no livro-caixa registradas
        $this->assertDatabaseHas('wallet_transactions', [
            'wallet_id' => $walletA->id,
            'transaction_type' => 'invoice_charge',
            'amount' => '50.00000000',
            'debit_credit_type' => 'debit',
        ]);
        $this->assertDatabaseHas('wallet_transactions', [
            'wallet_id' => $walletB->id,
            'transaction_type' => 'invoice_charge',
            'amount' => '50.00000000',
            'debit_credit_type' => 'debit',
        ]);
    }

    /**
     * CENÁRIO 2: Fatura futura não gera lançamento no livro-caixa.
     */
    public function test_future_invoice_does_not_generate_ledger_entry()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('100.00000000');
        $composerB = $this->createComposerUser('100.00000000');

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de Guia Pagode - Cobrança Futura',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $this->assertEquals('awaiting_event', $invoice->status);
        $this->assertNull($invoice->effective_date);

        // Saldos permanecem rigorosamente inalterados
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $walletB = Wallet::where('user_id', $composerB->id)->first();
        $this->assertEquals(0, bccomp('100.00000000', $walletA->available_balance, 2));
        $this->assertEquals(0, bccomp('100.00000000', $walletB->available_balance, 2));

        // Zero transações contábeis de invoice_charge criadas
        $this->assertEquals(0, WalletTransaction::where('transaction_type', 'invoice_charge')->count());
    }

    /**
     * CENÁRIO 3: Fatura futura aparece para o usuário no extrato financeiro.
     */
    public function test_future_invoice_appears_for_user_in_financial_history()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('50.00000000');
        $composerB = $this->createComposerUser('50.00000000');

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Nova Guia Pagode',
            'service_type' => 'producao_musical',
            'total_amount' => 60.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        // Acessa o extrato como Compositor A
        $response = $this->actingAs($composerA)
            ->get(route('minha-conta.pagamentos'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Pagamentos/Index')
            ->where('stats.cobrancas_futuras', fn ($val) => (float) $val == 30.0)
            ->where('stats.saldo_disponivel', fn ($val) => (float) $val == 50.0)
            ->has('cobrancas', 1)
            ->where('cobrancas.0.my_amount', fn ($val) => (float) $val == 30.0)
            ->where('cobrancas.0.status', 'awaiting_event')
        );
    }

    /**
     * CENÁRIO 4: Soma das cobranças bate exatamente com o total da fatura.
     */
    public function test_sum_of_future_charges_matches_total()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $c2 = $this->createComposerUser();
        $c3 = $this->createComposerUser();

        $track = $this->createMusicTrackWithComposers($c1, [$c2, $c3]);

        $totalAmount = 250.00;
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de Guia',
            'service_type' => 'producao_musical',
            'total_amount' => $totalAmount,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $chargesSum = (float) InvoiceCharge::where('invoice_id', $invoice->id)->sum('amount');
        $this->assertEquals($totalAmount, $chargesSum);
    }

    /**
     * CENÁRIO 5: Produção vinculada a obra identifica compositores cadastrados.
     */
    public function test_production_tied_to_track_identifies_composers()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $c2 = $this->createComposerUser();
        $track = $this->createMusicTrackWithComposers($c1, [$c2]);

        $composerIds = $this->invoiceService->getAllComposerIdsForTrack($track);

        $this->assertCount(2, $composerIds);
        $this->assertContains($c1->id, $composerIds);
        $this->assertContains($c2->id, $composerIds);
    }

    /**
     * CENÁRIO 6: Exclusão do usuário solicitante da cobrança.
     */
    public function test_requester_creator_is_excluded_from_charge()
    {
        // Se o próprio criador da fatura for um dos compositores da obra (ex: admin que também é compositor)
        $adminComposer = $this->createAdminUser();
        $otherComp1 = $this->createComposerUser();
        $otherComp2 = $this->createComposerUser();

        $track = $this->createMusicTrackWithComposers($adminComposer, [$otherComp1, $otherComp2]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia lançada pelo compositor admin',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $adminComposer);

        // O criador da fatura não deve ter cobrança criada
        $creatorCharge = InvoiceCharge::where('invoice_id', $invoice->id)->where('user_id', $adminComposer->id)->first();
        $this->assertNull($creatorCharge);

        // Apenas os outros dois compositores recebem cobrança
        $charges = InvoiceCharge::where('invoice_id', $invoice->id)->get();
        $this->assertCount(2, $charges);
        $this->assertEquals([$otherComp1->id, $otherComp2->id], $charges->pluck('user_id')->sort()->values()->toArray());
    }

    /**
     * CENÁRIO 7: Divisão igualitária entre os demais compositores.
     */
    public function test_equal_split_among_remaining_composers()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $c2 = $this->createComposerUser();
        $c3 = $this->createComposerUser();

        $track = $this->createMusicTrackWithComposers($c1, [$c2, $c3]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia 90 reais',
            'service_type' => 'producao_musical',
            'total_amount' => 90.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $charges = InvoiceCharge::where('invoice_id', $invoice->id)->get();
        $this->assertCount(3, $charges);
        foreach ($charges as $c) {
            $this->assertEquals(0, bccomp('30.00', $c->amount, 2));
        }
    }

    /**
     * CENÁRIO 8: Arredondamento determinístico (soma exata em centavos).
     */
    public function test_deterministic_rounding_exact_sum_in_cents()
    {
        $splits = $this->invoiceService->calculateDeterministicSplit('100.00', [10, 20, 30]);

        $this->assertCount(3, $splits);
        $this->assertEquals(0, bccomp('33.34', $splits[10], 2));
        $this->assertEquals(0, bccomp('33.33', $splits[20], 2));
        $this->assertEquals(0, bccomp('33.33', $splits[30], 2));

        $sum = bcadd(bcadd($splits[10], $splits[20], 2), $splits[30], 2);
        $this->assertEquals(0, bccomp('100.00', $sum, 2));
    }

    /**
     * CENÁRIO 9: Licenciamento efetiva a fatura automaticamente.
     */
    public function test_licensing_effectuates_awaiting_invoice()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('200.00000000');
        $composerB = $this->createComposerUser('200.00000000');

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia a ser cobrada no licenciamento',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $this->assertEquals('awaiting_event', $invoice->status);

        // Simula evento de licenciamento da obra
        $payment = Payment::create([
            'user_id' => $admin->id,
            'amount' => 500.00,
            'status' => 'PAID',
            'payment_type' => 'pix',
            'reference_id' => 'LIC-TEST-001',
        ]);

        $this->invoiceService->processLicensingEvent($payment, [$track->id]);

        $invoice->refresh();
        $this->assertEquals('effective', $invoice->status);
        $this->assertNotNull($invoice->effective_date);

        // Carteiras debitadas
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $walletB = Wallet::where('user_id', $composerB->id)->first();
        $this->assertEquals(0, bccomp('150.00000000', $walletA->available_balance, 2));
        $this->assertEquals(0, bccomp('150.00000000', $walletB->available_balance, 2));
    }

    /**
     * CENÁRIO 10: Idempotência: Licenciamento duplicado não duplica cobrança.
     */
    public function test_duplicate_licensing_does_not_duplicate_charge_idempotency()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('200.00000000');
        $track = $this->createMusicTrackWithComposers($composerA);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia idempotente',
            'service_type' => 'producao_musical',
            'total_amount' => 50.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $payment = Payment::create([
            'user_id' => $admin->id,
            'amount' => 500.00,
            'status' => 'PAID',
            'payment_type' => 'pix',
            'reference_id' => 'LIC-TEST-002',
        ]);

        // Executa duas vezes
        $this->invoiceService->processLicensingEvent($payment, [$track->id]);
        $this->invoiceService->processLicensingEvent($payment, [$track->id]);

        // Apenas um débito deve ter sido feito
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('150.00000000', $walletA->available_balance, 2));

        $txnCounts = WalletTransaction::where('wallet_id', $walletA->id)
            ->where('transaction_type', 'invoice_charge')
            ->count();
        $this->assertEquals(1, $txnCounts);
    }

    /**
     * CENÁRIO 11: Débito a compensar não altera saldo disponível e não permite saldo negativo.
     */
    public function test_insufficient_balance_applies_full_debit_permitting_negative_balance()
    {
        $admin = $this->createAdminUser();
        // Usuário tem apenas R$ 10,00 de saldo
        $composerA = $this->createComposerUser('10.00000000');
        $track = $this->createMusicTrackWithComposers($composerA);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de guia cara',
            'service_type' => 'producao_musical',
            'total_amount' => 60.00,
            'billing_moment' => 'immediate',
            'music_track_id' => $track->id,
        ], $admin);

        // Saldo disponível nunca fica negativo: permanece em 0.00 pois não permite saldo negativo
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('0.00000000', $walletA->available_balance, 2));
    }

    /**
     * CENÁRIO 12: Débito a compensar integra perfeitamente com o extrato (card a compensar) sem saldo disponível negativo.
     */
    public function test_negative_balance_integrates_with_statement()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('10.00000000');
        $track = $this->createMusicTrackWithComposers($composerA);

        $this->invoiceService->createInvoice([
            'description' => 'Produção de guia com saldo insuficiente',
            'service_type' => 'producao_musical',
            'total_amount' => 50.00,
            'billing_moment' => 'immediate',
            'music_track_id' => $track->id,
        ], $admin);

        $response = $this->actingAs($composerA)->get(route('minha-conta.pagamentos'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Pagamentos/Index')
            ->where('stats.saldo_disponivel', fn ($val) => (float) $val == 0.0)
            ->where('stats.a_compensar', fn ($val) => (float) $val == 50.0)
        );
    }

    /**
     * CENÁRIO 13: Cancelamento antes do evento não gera lançamento no livro-caixa.
     */
    public function test_cancellation_before_event_generates_no_ledger_entry()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('100.00000000');
        $track = $this->createMusicTrackWithComposers($composerA);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia que será cancelada',
            'service_type' => 'producao_musical',
            'total_amount' => 50.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $this->invoiceService->cancelInvoice($invoice, $admin, 'Desistência do arranjo');

        $invoice->refresh();
        $this->assertEquals('canceled', $invoice->status);

        $charge = InvoiceCharge::where('invoice_id', $invoice->id)->first();
        $this->assertEquals('canceled', $charge->status);

        // Nenhum lançamento no livro-caixa
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('100.00000000', $walletA->available_balance, 2));
        $this->assertEquals(0, WalletTransaction::where('wallet_id', $walletA->id)->count());
    }

    /**
     * CENÁRIO 14: Estorno após efetivação preserva histórico e lança contrapartida de crédito.
     */
    public function test_reversal_or_refund_after_effectuation_preserves_history_and_credits_wallet()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('100.00000000');
        $track = $this->createMusicTrackWithComposers($composerA);

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia que será efetivada e estornada',
            'service_type' => 'producao_musical',
            'total_amount' => 40.00,
            'billing_moment' => 'immediate',
            'music_track_id' => $track->id,
        ], $admin);

        // Saldo foi para 60.00
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('60.00000000', $walletA->available_balance, 2));

        // Estorna a fatura
        $this->invoiceService->cancelInvoice($invoice, $admin, 'Erro operacional na cobrança');

        $invoice->refresh();
        $this->assertEquals('refunded', $invoice->status);

        // Saldo voltou para 100.00
        $walletA->refresh();
        $this->assertEquals(0, bccomp('100.00000000', $walletA->available_balance, 2));

        // Transação de estorno registrada
        $this->assertDatabaseHas('wallet_transactions', [
            'wallet_id' => $walletA->id,
            'transaction_type' => 'invoice_charge_refund',
            'amount' => '40.00000000',
            'debit_credit_type' => 'credit',
        ]);

        // A transação original de débito permanece intacta
        $this->assertDatabaseHas('wallet_transactions', [
            'wallet_id' => $walletA->id,
            'transaction_type' => 'invoice_charge',
            'amount' => '40.00000000',
            'debit_credit_type' => 'debit',
        ]);
    }

    /**
     * CENÁRIO 15: Alteração posterior de compositores da obra não altera fatura já emitida (congelamento).
     */
    public function test_subsequent_alteration_of_track_composers_does_not_alter_emitted_invoice()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser();
        $composerB = $this->createComposerUser();

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        // Emite fatura com A e B (50 cada)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia congelada',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        // Posteriormente, um terceiro compositor C é adicionado à obra
        $composerC = $this->createComposerUser();
        $track->composersPivot()->attach($composerC->id, ['share' => 33.33, 'role' => 'Compositor']);

        // As cobranças da fatura emitida anteriormente continuam apenas para A e B de R$ 50 cada
        $charges = InvoiceCharge::where('invoice_id', $invoice->id)->get();
        $this->assertCount(2, $charges);
        $this->assertEquals([$composerA->id, $composerB->id], $charges->pluck('user_id')->sort()->values()->toArray());
        $this->assertEquals(0, bccomp('50.00', $charges->first()->amount, 2));
    }

    /**
     * TESTE ADMIN: Usuário comum não pode acessar o painel de faturas (403).
     */
    public function test_non_admin_cannot_access_invoices_admin()
    {
        $composer = $this->createComposerUser();

        $response = $this->actingAs($composer)
            ->get(route('admin.financeiro.invoices.index'));

        $response->assertForbidden();
    }

    /**
     * TESTE ADMIN: Administrador pode acessar listagem de faturas.
     */
    public function test_admin_can_access_invoices_index()
    {
        $admin = $this->createAdminUser();

        $response = $this->actingAs($admin)
            ->get(route('admin.financeiro.invoices.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/Financial/Invoices/Index')
            ->has('invoices')
            ->has('stats')
        );
    }

    /**
     * TESTE ADMIN: Endpoint de prévia de rateio retorna divisões corretas.
     */
    public function test_admin_preview_split_endpoint()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $c2 = $this->createComposerUser();
        $track = $this->createMusicTrackWithComposers($c1, [$c2]);

        $response = $this->actingAs($admin)
            ->postJson(route('admin.financeiro.invoices.preview-split'), [
                'total_amount' => 100.00,
                'music_track_id' => $track->id,
            ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'total_amount' => 100.0,
        ]);
        $response->assertJsonCount(2, 'splits');
    }

    /**
     * TESTE ADMIN: Endpoint de criação de fatura via POST.
     */
    public function test_admin_store_invoice_endpoint()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $track = $this->createMusicTrackWithComposers($c1);

        $response = $this->actingAs($admin)
            ->post(route('admin.financeiro.invoices.store'), [
                'description' => 'Guia via HTTP',
                'service_type' => 'producao_musical',
                'total_amount' => 150.00,
                'billing_moment' => 'event_conditioned',
                'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
                'music_track_id' => $track->id,
            ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('invoices', [
            'description' => 'Guia via HTTP',
            'status' => 'awaiting_event',
            'total_amount' => '150.00000000',
        ]);
    }

    /**
     * TESTE: Criação de fatura com data futura e processamento de vencimento.
     */
    public function test_future_date_invoice_creation_and_due_date_effectuation()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('200.00000000');
        $composerB = $this->createComposerUser('200.00000000');

        $dueDate = now()->addDays(5)->toDateString();

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção com data futura agendada',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'future_date',
            'due_date' => $dueDate,
            'target_user_ids' => [$composerA->id, $composerB->id],
        ], $admin);

        $this->assertEquals('awaiting_event', $invoice->status);
        $this->assertEquals('future_date', $invoice->billing_moment);
        $this->assertEquals('DATA_FUTURA', $invoice->trigger_event);
        $this->assertEquals($dueDate, $invoice->due_date->toDateString());
        $this->assertCount(2, $invoice->charges);

        // Carteiras não devem ter sido alteradas ainda
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('200.00000000', $walletA->available_balance, 2));

        // Processa faturas com vencimento para hoje (não deve efetivar a fatura futura de 5 dias)
        $processed = $this->invoiceService->processDueInvoices(now()->toDateString());
        $this->assertEquals(0, $processed);
        $invoice->refresh();
        $this->assertEquals('awaiting_event', $invoice->status);

        // Processa na data do vencimento
        $processed = $this->invoiceService->processDueInvoices($dueDate);
        $this->assertEquals(1, $processed);

        $invoice->refresh();
        $this->assertEquals('effective', $invoice->status);
        $this->assertNotNull($invoice->effective_date);

        // Carteiras agora foram debitadas em 50 cada
        $walletA->refresh();
        $walletB = Wallet::where('user_id', $composerB->id)->first();
        $this->assertEquals(0, bccomp('150.00000000', $walletA->available_balance, 2));
        $this->assertEquals(0, bccomp('150.00000000', $walletB->available_balance, 2));
    }

    /**
     * TESTE ADMIN: Validação de data futura no endpoint POST.
     */
    public function test_admin_store_invoice_with_future_date_validation()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();

        // 1. Data no passado/hoje deve falhar
        $responseFail = $this->actingAs($admin)
            ->post(route('admin.financeiro.invoices.store'), [
                'description' => 'Guia com data inválida',
                'service_type' => 'producao_musical',
                'total_amount' => 100.00,
                'billing_moment' => 'future_date',
                'due_date' => now()->toDateString(), // hoje (deve ser after:today)
                'target_user_ids' => [$c1->id],
            ]);

        $responseFail->assertSessionHasErrors(['due_date']);

        // 2. Data no futuro deve ter sucesso
        $futureDate = now()->addDays(3)->toDateString();
        $responseOk = $this->actingAs($admin)
            ->post(route('admin.financeiro.invoices.store'), [
                'description' => 'Guia com data futura válida',
                'service_type' => 'producao_musical',
                'total_amount' => 100.00,
                'billing_moment' => 'future_date',
                'due_date' => $futureDate,
                'target_user_ids' => [$c1->id],
            ]);

        $responseOk->assertRedirect();
        $invoice = Invoice::where('description', 'Guia com data futura válida')->first();
        $this->assertNotNull($invoice);
        $this->assertEquals('future_date', $invoice->billing_moment);
        $this->assertEquals($futureDate, $invoice->due_date->toDateString());
        $this->assertEquals('awaiting_event', $invoice->status);
    }

    /**
     * TESTE: Juros diários e multa por atraso com valores padrão.
     */
    public function test_invoice_daily_interest_and_late_fee_defaults()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Guia com juros e multa default',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'immediate',
            'target_user_ids' => [$c1->id],
        ], $admin);

        $this->assertEquals(0.0333, (float) $invoice->daily_interest_rate);
        $this->assertEquals(2.00, (float) $invoice->late_fee_rate);
    }

    /**
     * TESTE: Criação de fatura Já Quitada (Ajuste de lançamentos).
     * A fatura e as cobranças nascem com status 'paid', sem criar débito adicional na carteira.
     */
    public function test_admin_can_create_already_paid_invoice_for_adjustment_without_debiting_composer()
    {
        $admin = $this->createAdminUser();
        $composer = $this->createComposerUser('200.00000000');
        $initialWallet = Wallet::where('user_id', $composer->id)->first();

        $response = $this->actingAs($admin)
            ->post(route('admin.financeiro.invoices.store'), [
                'description' => 'Ajuste de lançamento de produção anterior',
                'service_type' => 'producao_musical',
                'total_amount' => 150.00,
                'billing_moment' => 'already_paid',
                'target_user_ids' => [$composer->id],
            ]);

        $response->assertRedirect();

        $invoice = Invoice::where('description', 'Ajuste de lançamento de produção anterior')->first();
        $this->assertNotNull($invoice);
        $this->assertEquals('paid', $invoice->status);
        $this->assertEquals('already_paid', $invoice->billing_moment);
        $this->assertEquals('Quitada', $invoice->status_label);
        $this->assertEquals('Já Quitada (Ajuste)', $invoice->billing_moment_label);

        $this->assertCount(1, $invoice->charges);
        $charge = $invoice->charges->first();
        $this->assertEquals('paid', $charge->status);
        $this->assertEquals('Quitada', $charge->status_label);
        $this->assertNull($charge->wallet_transaction_id);

        // A carteira do compositor NÃO sofre débito (permanece com 200.00)
        $wallet = Wallet::where('user_id', $composer->id)->first();
        $this->assertEquals(0, bccomp('200.00', $wallet->available_balance, 2));
        $this->assertNull(WalletTransaction::where('wallet_id', $wallet->id)->where('transaction_type', 'invoice_charge')->first());
    }

    /**
     * TESTE: Fatura imediata gera débito em conta (Débito Lançado), NÃO é tratada como Quitada.
     */
    public function test_immediate_invoice_is_effective_debit_in_account_not_paid()
    {
        $admin = $this->createAdminUser();
        $composer = $this->createComposerUser('100.00000000');

        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Cobrança imediata com débito em conta',
            'service_type' => 'producao_musical',
            'total_amount' => 60.00,
            'billing_moment' => 'immediate',
            'target_user_ids' => [$composer->id],
        ], $admin);

        $this->assertEquals('effective', $invoice->status);
        $this->assertEquals('Débito Lançado', $invoice->status_label);
        $this->assertNotEquals('paid', $invoice->status);
        $this->assertNotEquals('Quitada', $invoice->status_label);

        $charge = $invoice->charges->first();
        $this->assertEquals('effective', $charge->status);
        $this->assertEquals('Débito Lançado', $charge->status_label);
        $this->assertNotNull($charge->wallet_transaction_id);

        // Carteira foi debitada em 60
        $wallet = Wallet::where('user_id', $composer->id)->first();
        $this->assertEquals(0, bccomp('40.00', $wallet->available_balance, 2));
    }

    /**
     * TESTE: Quitação de cobrança já efetivada via checkout (PIX/Cartão) credita a carteira e zera o saldo devedor.
     */
    public function test_user_can_settle_effective_invoices_via_payment_which_credits_wallet_and_marks_paid()
    {
        $admin = $this->createAdminUser();
        $composer = $this->createComposerUser('0.00000000');

        // Cria fatura imediata de R$ 110,00 gerando débito em conta (saldo fica -110.00)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de guia de R$ 110',
            'service_type' => 'guia_musical',
            'total_amount' => 110.00,
            'billing_moment' => 'immediate',
            'target_user_ids' => [$composer->id],
        ], $admin);

        $wallet = Wallet::where('user_id', $composer->id)->first();
        // Não existe saldo disponível negativo: carteira permanece em 0.00 e débito fica no card a compensar
        $this->assertEquals(0, bccomp('0.00', $wallet->available_balance, 2));

        $charge = $invoice->charges->first();
        $this->assertEquals('effective', $charge->status);

        // Simula pagamento de quitação externo via checkout
        $payment = Payment::create([
            'reference_id' => 'FATURA-' . $composer->id . '-' . time(),
            'order_id' => 'ORD-SETTLE-' . uniqid(),
            'user_id' => $composer->id,
            'amount' => 110.00,
            'status' => 'PAID',
            'paid_at' => now(),
            'payment_type' => 'pix',
            'response_data' => [
                'charge_ids' => [$charge->id],
                'pricing_result' => ['rule_id' => 'INVOICE_SETTLEMENT'],
            ],
        ]);

        $contractService = app(\App\Services\ContractService::class);
        $contractService->finalizePaymentService($payment);

        $charge->refresh();
        $this->assertEquals('paid', $charge->status);
        $this->assertEquals('Quitada', $charge->status_label);
        $this->assertEquals($payment->id, $charge->metadata['settled_via_payment_id']);

        $invoice->refresh();
        $this->assertEquals('paid', $invoice->status);
        $this->assertEquals('Quitada', $invoice->status_label);

        // Carteira foi creditada no valor de 110, regularizando o saldo negativo de volta para 0.00
        $wallet->refresh();
        $this->assertEquals(0, bccomp('0.00', $wallet->available_balance, 2));

        // Transação de compensação contábil existe no livro-caixa
        $settlementTx = WalletTransaction::where('wallet_id', $wallet->id)
            ->where('transaction_type', 'invoice_charge_settlement')
            ->first();
        $this->assertNotNull($settlementTx);
        $this->assertEquals('credit', $settlementTx->debit_credit_type);
        $this->assertEquals(0, bccomp('110.00', $settlementTx->amount, 2));
    }

    /**
     * TESTE: Quitação antecipada de cobrança futura marca como Quitada e impede débito futuro quando a obra for licenciada.
     */
    public function test_user_can_settle_future_charge_in_advance_which_marks_paid_without_duplicate_ledger_entry()
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser('50.00000000');
        $composerB = $this->createComposerUser('50.00000000');

        $track = $this->createMusicTrackWithComposers($composerA, [$composerB]);

        // Cria fatura condicionada ao licenciamento (50 para cada compositor)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de R$ 100 condicionada ao licenciamento',
            'service_type' => 'producao_musical',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $chargeA = InvoiceCharge::where('invoice_id', $invoice->id)->where('user_id', $composerA->id)->first();
        $this->assertEquals('awaiting_event', $chargeA->status);

        // Compositor A decide quitar antecipadamente via checkout
        $payment = Payment::create([
            'reference_id' => 'FATURA-' . $composerA->id . '-' . time(),
            'order_id' => 'ORD-SETTLE-ADV-' . uniqid(),
            'user_id' => $composerA->id,
            'amount' => 50.00,
            'status' => 'PAID',
            'paid_at' => now(),
            'payment_type' => 'credit_card',
            'response_data' => [
                'charge_ids' => [$chargeA->id],
                'pricing_result' => ['rule_id' => 'INVOICE_SETTLEMENT'],
            ],
        ]);

        $contractService = app(\App\Services\ContractService::class);
        $contractService->finalizePaymentService($payment);

        $chargeA->refresh();
        $this->assertEquals('paid', $chargeA->status);
        $this->assertTrue($chargeA->metadata['settled_in_advance']);

        // Carteira do compositor A NÃO foi debitada nem alterada (continua com 50.00)
        $walletA = Wallet::where('user_id', $composerA->id)->first();
        $this->assertEquals(0, bccomp('50.00', $walletA->available_balance, 2));

        // Mais tarde, a obra é licenciada no sistema!
        $licensingPayment = Payment::create([
            'reference_id' => 'LICENSE-BATCH-' . time(),
            'order_id' => 'ORD-LIC-' . uniqid(),
            'amount' => 1500.00,
            'status' => 'PAID',
            'payment_type' => 'pix',
        ]);
        $this->invoiceService->processLicensingEvent($licensingPayment, [$track->id]);

        // Compositor A CONTINUA intacto e sua cobrança continua quitada sem débitos adicionais
        $chargeA->refresh();
        $this->assertEquals('paid', $chargeA->status);
        $walletA->refresh();
        $this->assertEquals(0, bccomp('50.00', $walletA->available_balance, 2));

        // Já o compositor B (que não havia quitado) foi devidamente debitado
        $chargeB = InvoiceCharge::where('invoice_id', $invoice->id)->where('user_id', $composerB->id)->first();
        $this->assertEquals('effective', $chargeB->status);
        $walletB = Wallet::where('user_id', $composerB->id)->first();
        $this->assertEquals(0, bccomp('0.00', $walletB->available_balance, 2));
    }

    public function test_beneficiary_receives_independent_compensation_entries_and_partial_settlement(): void
    {
        $creator = $this->createAdminUser();
        $creator->update(['nome_artistico' => 'MC Criador']);
        $partnerA = User::factory()->create(['name' => 'Parceiro Alpha', 'nome_artistico' => 'MC Alpha']);
        $partnerB = User::factory()->create(['name' => 'Parceiro Beta', 'nome_artistico' => 'MC Beta']);

        $track = $this->createMusicTrackWithComposers($creator, [$partnerA, $partnerB]);

        // Criador emite fatura de produção musical de R$ 60,00 dividida entre os 2 parceiros (R$ 30,00 cada)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção Musical - Hit do Verão',
            'service_type' => 'producao_musical',
            'total_amount' => 60.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
            'target_user_ids' => [$partnerA->id, $partnerB->id],
        ], $creator);

        $this->assertCount(2, $invoice->charges);
        $chargeA = $invoice->charges->where('user_id', $partnerA->id)->first();
        $chargeB = $invoice->charges->where('user_id', $partnerB->id)->first();
        $this->assertNotNull($chargeA);
        $this->assertNotNull($chargeB);
        $this->assertEquals(30.00, (float)$chargeA->amount);
        $this->assertEquals(30.00, (float)$chargeB->amount);

        // Verifica que foram gerados DOIS lançamentos a compensar para o criador beneficiário
        $creatorWallet = Wallet::where('user_id', $creator->id)->first();
        $compTxs = WalletTransaction::where('wallet_id', $creatorWallet->id)
            ->where('transaction_type', 'invoice_partner_compensation')
            ->get();

        $this->assertCount(2, $compTxs);

        $compTxA = $compTxs->firstWhere('metadata.partner_charge_id', $chargeA->id);
        $compTxB = $compTxs->firstWhere('metadata.partner_charge_id', $chargeB->id);

        $this->assertNotNull($compTxA);
        $this->assertNotNull($compTxB);
        $this->assertEquals('A_COMPENSAR', $compTxA->metadata['status']);
        $this->assertEquals('A_COMPENSAR', $compTxB->metadata['status']);
        $this->assertEquals($compTxA->id, $chargeA->metadata['beneficiary_wallet_transaction_id']);
        $this->assertEquals($compTxB->id, $chargeB->metadata['beneficiary_wallet_transaction_id']);

        // Saldo disponível do criador ainda é 0 (não foi adiantado)
        $this->assertEquals(0, bccomp('0.00', $creatorWallet->available_balance, 2));

        // Parceiro A quita a sua cota de R$ 30,00 via checkout
        $paymentA = Payment::create([
            'reference_id' => 'FATURA-' . $partnerA->id . '-' . time(),
            'order_id' => 'ORD-COMP-A-' . uniqid(),
            'user_id' => $partnerA->id,
            'amount' => 30.00,
            'status' => 'PAID',
            'paid_at' => now(),
            'payment_type' => 'pix',
            'response_data' => [
                'charge_ids' => [$chargeA->id],
            ],
        ]);

        $contractService = app(\App\Services\ContractService::class);
        $contractService->finalizePaymentService($paymentA);

        // Cobrança do Parceiro A foi quitada
        $chargeA->refresh();
        $this->assertEquals('paid', $chargeA->status);

        // Baixa parcial: apenas a compensação do Parceiro A foi baixada e creditada
        $compTxA->refresh();
        $this->assertEquals('paid', $compTxA->metadata['status']);

        // Compensação do Parceiro B continua pendente (A Compensar)
        $compTxB->refresh();
        $this->assertEquals('A_COMPENSAR', $compTxB->metadata['status']);

        // Carteira do criador recebeu exatamente R$ 30,00 da baixa parcial
        $creatorWallet->refresh();
        $this->assertEquals(0, bccomp('30.00', $creatorWallet->available_balance, 2));

        // Consulta extrato do criador para validar visualização no dashboard
        $response = $this->actingAs($creator)
            ->withSession(['active_role' => 'compositor'])
            ->get(route('minha-conta.pagamentos'));
        $response->assertOk();

        // O card "A Compensar" deve somar apenas a cota restante (R$ 30,00 do parceiro B)
        $props = $response->getOriginalContent()->getData()['page']['props'];
        $this->assertEquals(30.00, (float)$props['stats']['a_compensar']);

        // No extrato de lançamentos, devem existir duas linhas separadas
        $entries = collect($props['pagamentos']['data']);
        $partnerAEntry = $entries->firstWhere('partner_charge_id', $chargeA->id);
        $partnerBEntry = $entries->firstWhere('partner_charge_id', $chargeB->id);

        $this->assertNotNull($partnerAEntry);
        $this->assertNotNull($partnerBEntry);
        $this->assertEquals('LIBERADO', $partnerAEntry['status']);
        $this->assertEquals('A_COMPENSAR', $partnerBEntry['status']);
        $this->assertStringContainsString('Parte de MC Alpha', $partnerAEntry['description']);
        $this->assertStringContainsString('Parte de MC Beta', $partnerBEntry['description']);
    }

    public function test_cannot_checkout_charge_awaiting_event_via_pix_or_cartao(): void
    {
        $admin = $this->createAdminUser();
        $composerA = $this->createComposerUser();
        $partner = $this->createComposerUser();

        $track = $this->createMusicTrackWithComposers($composerA, [$partner]);

        // Cria fatura condicionada ao licenciamento (status = awaiting_event)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção condicionada ao licenciamento',
            'service_type' => 'arranjador',
            'total_amount' => 100.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
        ], $admin);

        $charge = InvoiceCharge::where('invoice_id', $invoice->id)->where('user_id', $partner->id)->firstOrFail();
        $this->assertEquals('awaiting_event', $charge->status);

        // Tentativa de pagamento manual via PIX deve ser rejeitada com 422
        $responsePix = $this->actingAs($partner)->postJson('/api/v3/pagamento/pix', [
            'reference' => 'FATURA-' . $partner->id . '-' . time(),
            'customer_name' => $partner->name,
            'customer_email' => 'partner@example.com',
            'customer_cpf' => '123.456.789-00',
            'items' => [
                [
                    'reference_id' => 'INVOICE-CHARGE-' . $charge->id,
                    'name' => 'Quitação de Fatura #' . $invoice->invoice_number,
                    'unit_amount' => 10000,
                    'quantity' => 1,
                    'charge_id' => $charge->id,
                ],
            ],
            'charge_ids' => [$charge->id],
        ]);

        $responsePix->assertStatus(422);
        $responsePix->assertJson([
            'success' => false,
            'message' => 'Faturas com status "Aguardando Evento" dependem do saldo de licenciamento e não podem ser quitadas manualmente.',
        ]);

        // Tentativa de pagamento manual via Cartão deve ser rejeitada com 422
        $responseCard = $this->actingAs($partner)->postJson('/api/v3/pagamento/cartao', [
            'reference' => 'FATURA-' . $partner->id . '-' . time(),
            'customer_name' => $partner->name,
            'customer_email' => 'partner@example.com',
            'customer_cpf' => '123.456.789-00',
            'card_number' => '4111111111111111',
            'card_expiry' => '12/28',
            'card_cvv' => '123',
            'card_holder' => 'TEST USER',
            'card_token' => 'tok_test_dummy',
            'installments' => 1,
            'items' => [
                [
                    'reference_id' => 'INVOICE-CHARGE-' . $charge->id,
                    'name' => 'Quitação de Fatura #' . $invoice->invoice_number,
                    'unit_amount' => 10000,
                    'quantity' => 1,
                    'charge_id' => $charge->id,
                ],
            ],
            'charge_ids' => [$charge->id],
        ]);

        $responseCard->assertStatus(422);
        $responseCard->assertJson([
            'success' => false,
            'message' => 'Faturas com status "Aguardando Evento" dependem do saldo de licenciamento e não podem ser quitadas manualmente.',
        ]);
    }

    public function test_catalog_revenue_release_automatically_compensates_conditioned_invoices(): void
    {
        $creator = $this->createAdminUser();
        $creator->update(['nome_artistico' => 'Produtor Top']);
        $partner = User::factory()->create(['name' => 'Compositor Hit', 'nome_artistico' => 'MC Hit']);

        $track = $this->createMusicTrackWithComposers($creator, [$partner]);

        // 1. Criador emite fatura condicionada ao licenciamento da obra (R$ 60,00)
        $invoice = $this->invoiceService->createInvoice([
            'description' => 'Produção de guia musical',
            'service_type' => 'producao_musical',
            'total_amount' => 60.00,
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'music_track_id' => $track->id,
            'target_user_ids' => [$partner->id],
        ], $creator);

        $charge = $invoice->charges->first();
        $this->assertEquals('awaiting_event', $charge->status);

        // 2. Ocorre o licenciamento da obra (venda com repasse de R$ 264,03 em carência)
        $payment = Payment::create([
            'reference_id' => 'LIC-COMP-' . time(),
            'order_id' => 'ORD-LIC-' . uniqid(),
            'user_id' => $partner->id,
            'amount' => 1000.00,
            'status' => 'PAID',
            'paid_at' => now(),
            'payment_type' => 'pix',
            'response_data' => [],
        ]);
        $payment->licensedTracks()->attach($track->id);

        $this->invoiceService->processLicensingEvent($payment, [$track->id]);

        $charge->refresh();
        $this->assertEquals('effective', $charge->status);

        // 3. Libera o saldo de carência para USER_AVAILABLE (R$ 264,03)
        $partnerWallet = Wallet::where('user_id', $partner->id)->first();

        // Venda inicial em carência (crédito AUTHOR_PAYABLE na carteira do parceiro)
        $systemUser = User::factory()->create(['name' => 'Gateway System']);
        $systemWallet = Wallet::firstOrCreate(['user_id' => $systemUser->id]);
        $saleEvent = \App\Models\Financial\FinancialEvent::create([
            'event_type' => 'sale_payout',
            'idempotency_key' => 'sale_tx_partner_' . time(),
            'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
            'payload' => ['wallet_id' => $partnerWallet->id],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Test',
        ]);
        $ledgerService = app(\App\Services\Financial\LedgerService::class);
        $ledgerService->record(new \App\DTO\Financial\JournalEntryDTO(
            $saleEvent->id,
            'system',
            'sale_payout',
            'Venda de licenciamento',
            [
                new \App\DTO\Financial\TransactionDTO(
                    $systemWallet->id,
                    \App\Enums\Financial\LedgerAccountType::GATEWAY_CLEARING,
                    'sale_payout',
                    'debit',
                    '264.03'
                ),
                new \App\DTO\Financial\TransactionDTO(
                    $partnerWallet->id,
                    \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                    'sale_payout',
                    'credit',
                    '264.03'
                ),
            ]
        ));

        // Dispara split_release balanceado (debit AUTHOR_PAYABLE, credit USER_AVAILABLE)
        $event = \App\Models\Financial\FinancialEvent::create([
            'event_type' => 'split_release',
            'idempotency_key' => 'release_tx_partner_' . time(),
            'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
            'payload' => [
                'released_amount' => '264.03',
                'wallet_id' => $partnerWallet->id,
            ],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Test',
        ]);

        $ledgerService->record(new \App\DTO\Financial\JournalEntryDTO(
            $event->id,
            'admin',
            'split_release',
            'Liberação de repasse',
            [
                new \App\DTO\Financial\TransactionDTO(
                    $partnerWallet->id,
                    \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                    'split_release',
                    'debit',
                    '264.03'
                ),
                new \App\DTO\Financial\TransactionDTO(
                    $partnerWallet->id,
                    \App\Enums\Financial\LedgerAccountType::USER_AVAILABLE,
                    'split_release',
                    'credit',
                    '264.03'
                ),
            ]
        ));

        app(\App\Services\Financial\WalletRebuilderService::class)->rebuild($partnerWallet->id);

        // 4. Executa a compensação contábil para o parceiro
        $this->invoiceService->settleCompensatedChargesForUser($partner);

        $charge->refresh();
        $this->assertEquals('paid', $charge->status);
        $this->assertEquals('catalog_revenue_compensation', $charge->metadata['settled_via']);

        // 5. Verifica extrato contábil via PaymentHistoryController
        $controller = app(\App\Http\Controllers\PaymentHistoryController::class);
        $request = \Illuminate\Http\Request::create('/dashboard/extrato', 'GET');
        $request->setUserResolver(fn() => $partner);
        $response = $controller->index($request);
        $props = $response->toResponse($request)->getOriginalContent()['page']['props'];

        $stats = $props['stats'];
        $this->assertEquals(0.00, $stats['a_compensar']);
        $this->assertEquals(204.03, round($stats['saldo_disponivel'], 2));

        $invoiceEntry = collect($props['pagamentos']['data'])->firstWhere('is_invoice_charge', true);
        $this->assertNotNull($invoiceEntry);
        $this->assertEquals('COMPENSADA', $invoiceEntry['status']);
        $this->assertTrue($invoiceEntry['is_compensated']);
        $this->assertEquals('catalog_revenue_compensation', $invoiceEntry['charge_settled_via']);

        // 6. Beneficiário teve os R$ 60,00 creditados em sua carteira
        $creatorWallet = Wallet::where('user_id', $creator->id)->first();
        $this->assertEquals(60.00, (float) $creatorWallet->available_balance);
    }

    public function test_user_can_settle_future_date_charge_via_available_balance(): void
    {
        $creator = $this->createAdminUser();
        $partner = User::factory()->create();
        $track = $this->createMusicTrackWithComposers($creator, [$partner]);

        // Dá saldo disponível ao parceiro (R$ 100,00)
        $partnerWallet = Wallet::firstOrCreate(['user_id' => $partner->id]);
        $partnerWallet->available_balance = '100.00000000';
        $partnerWallet->save();

        $invoice = $this->invoiceService->createInvoice([
            'service_type' => 'PRODUCAO_MUSICAL',
            'total_amount' => 50.00,
            'description' => 'Produção data futura',
            'billing_moment' => 'future_date',
            'due_date' => now()->addDays(5)->toDateString(),
            'music_track_id' => $track->id,
            'created_by_user_id' => $creator->id,
            'beneficiary_user_id' => $creator->id,
        ], $creator);

        $charge = $invoice->charges()->where('user_id', $partner->id)->first();
        $this->assertEquals('awaiting_event', $charge->status);

        $this->actingAs($partner);
        $response = $this->postJson('/api/v3/pagamento/saldo', [
            'charge_ids' => [$charge->id],
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $charge->refresh();
        $this->assertEquals('paid', $charge->status);
        $this->assertEquals('account_balance', $charge->metadata['settled_via']);
        $this->assertTrue($charge->metadata['settled_in_advance']);

        $partnerWallet->refresh();
        $this->assertEquals(50.00, (float) $partnerWallet->available_balance);

        $invoice->refresh();
        $this->assertEquals('paid', $invoice->status);
    }

    public function test_user_cannot_settle_via_balance_when_insufficient(): void
    {
        $creator = $this->createAdminUser();
        $partner = User::factory()->create();
        $track = $this->createMusicTrackWithComposers($creator, [$partner]);

        $partnerWallet = Wallet::firstOrCreate(['user_id' => $partner->id]);
        $partnerWallet->available_balance = '20.00000000';
        $partnerWallet->save();

        $invoice = $this->invoiceService->createInvoice([
            'service_type' => 'PRODUCAO_MUSICAL',
            'total_amount' => 50.00,
            'description' => 'Produção data futura',
            'billing_moment' => 'future_date',
            'due_date' => now()->addDays(5)->toDateString(),
            'music_track_id' => $track->id,
            'created_by_user_id' => $creator->id,
        ], $creator);

        $charge = $invoice->charges()->where('user_id', $partner->id)->first();

        $this->actingAs($partner);
        $response = $this->postJson('/api/v3/pagamento/saldo', [
            'charge_ids' => [$charge->id],
        ]);

        $response->assertStatus(422);
        $response->assertJson(['success' => false]);
        $this->assertStringContainsString('Saldo disponível insuficiente', $response->json('message'));

        $charge->refresh();
        $this->assertEquals('awaiting_event', $charge->status);
    }

    /**
     * TESTE: Prévia de rateio inclui simulação preditiva de recebimento líquido com margem (PIX vs Cartão).
     */
    public function test_preview_split_returns_payout_simulation_with_margins_and_gateway_scenarios()
    {
        $admin = $this->createAdminUser();
        $c1 = $this->createComposerUser();
        $c2 = $this->createComposerUser();
        $track = $this->createMusicTrackWithComposers($c1, [$c2]);

        $response = $this->actingAs($admin)
            ->postJson(route('admin.financeiro.invoices.preview-split'), [
                'total_amount' => 120.00,
                'music_track_id' => $track->id,
            ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'total_amount' => 120.0,
        ]);

        $data = $response->json();
        $this->assertArrayHasKey('payout_simulation', $data);
        $sim = $data['payout_simulation'];

        $this->assertEquals(120.0, $sim['total_nominal']);
        $this->assertEquals(2, $sim['charges_count']);
        $this->assertNotNull($sim['pix_scenario']);
        $this->assertNotNull($sim['card_scenario']);
        $this->assertNotNull($sim['total_net_range_formatted']);
        $this->assertGreaterThan(0, $sim['total_net_min']);
        $this->assertGreaterThanOrEqual($sim['total_net_min'], $sim['total_net_max']);

        // Cada split possui simulação individual por cota
        $this->assertCount(2, $data['splits']);
        foreach ($data['splits'] as $split) {
            $this->assertArrayHasKey('simulation', $split);
            $this->assertEquals(60.0, $split['simulation']['nominal']);
            $this->assertEquals(47.53, $split['simulation']['pix']['net_received']);
            $this->assertEquals(45.77, $split['simulation']['credit_card']['net_received']);
            $this->assertEquals(1.76, round($split['simulation']['pix']['net_received'] - $split['simulation']['credit_card']['net_received'], 2));
        }
    }

    /**
     * TESTE: Cálculo automático de juros e multa para cobrança vencida.
     */
    public function test_overdue_charges_calculation_with_late_fee_and_daily_interest()
    {
        $admin = $this->createAdminUser();
        $composer = $this->createComposerUser();

        $pastDueDate = now()->subDays(10)->toDateString();

        $invoice = $this->invoiceService->createInvoice([
            'total_amount' => '100.00',
            'description' => 'Serviço com Vencimento no Passado',
            'billing_moment' => 'future_date',
            'due_date' => $pastDueDate,
            'late_fee_rate' => 2.00,
            'daily_interest_rate' => 0.0333,
            'target_user_ids' => [$composer->id],
        ], $admin);

        $charge = $invoice->charges()->first();
        $this->assertNotNull($charge);

        $calc = $this->invoiceService->calculateOverdueForCharge($charge);

        $this->assertTrue($calc['is_overdue']);
        $this->assertEquals(10, $calc['days_overdue']);
        $this->assertEquals(100.00, $calc['principal_amount']);
        $this->assertEquals(2.00, $calc['late_fee_amount']);
        $this->assertEquals(0.33, $calc['daily_interest_amount']);
        $this->assertEquals(2.33, $calc['total_overdue_charges']);
        $this->assertEquals(102.33, $calc['total_amount']);
        $this->assertEquals(10233, $calc['total_amount_centavos']);
        $this->assertEquals(10000, $calc['principal_centavos']);
        $this->assertEquals(200, $calc['late_fee_centavos']);
        $this->assertEquals(33, $calc['daily_interest_centavos']);
    }

    /**
     * TESTE: Checkout PIX calcula e cobra o valor corrigido com itens discriminados (principal, multa e juros).
     */
    public function test_pix_checkout_calculates_and_charges_corrected_amount_with_itemized_breakdown()
    {
        \Illuminate\Support\Facades\Http::fake([
            '*/orders' => \Illuminate\Support\Facades\Http::response([
                'id' => 'ORD-PIX-OVERDUE-123',
                'status' => 'WAITING_PAYMENT',
                'qr_codes' => [
                    [
                        'text' => '00020126580014br.gov.bcb.pix...',
                        'links' => [
                            ['rel' => 'QRCODE.PNG', 'href' => 'https://pagbank.fake/qrcode.png']
                        ]
                    ]
                ]
            ], 200),
        ]);

        $admin = $this->createAdminUser();
        $composer = $this->createComposerUser();

        $pastDueDate = now()->subDays(15)->toDateString();

        $invoice = $this->invoiceService->createInvoice([
            'total_amount' => '200.00',
            'description' => 'Produção Vencida',
            'billing_moment' => 'future_date',
            'due_date' => $pastDueDate,
            'late_fee_rate' => 2.00,
            'daily_interest_rate' => 0.0333,
            'target_user_ids' => [$composer->id],
        ], $admin);

        $charge = $invoice->charges()->first();

        $response = $this->actingAs($composer)
            ->postJson('/api/v3/pagamento/pix', [
                'reference' => "FATURA-{$composer->id}-" . time(),
                'customer_name' => $composer->name,
                'customer_email' => $composer->email,
                'customer_cpf' => '12345678901',
                'target_context' => 'invoice_settlement',
                'is_invoice' => true,
                'charge_ids' => [$charge->id],
                'items' => [
                    [
                        'reference_id' => "INVOICE-CHARGE-{$charge->id}",
                        'name' => "Fatura #{$invoice->invoice_number}",
                        'unit_amount' => 20000,
                        'quantity' => 1,
                        'charge_id' => $charge->id,
                    ]
                ]
            ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'order_id' => 'ORD-PIX-OVERDUE-123',
        ]);

        // Verifica o payload enviado ao PagBank
        \Illuminate\Support\Facades\Http::assertSent(function ($request) use ($invoice, $charge) {
            $data = $request->data();

            // 15 dias de atraso em 200.00:
            // Multa: 2% de 200.00 = 4.00 (400 centavos)
            // Juros: 200.00 * 0.0333% * 15 = 0.999 -> 1.00 (100 centavos)
            // Total: 205.00 (20500 centavos)
            $this->assertEquals(20500, $data['qr_codes'][0]['amount']['value']);

            // Itens discriminados
            $items = $data['items'];
            $this->assertCount(3, $items);

            $this->assertEquals("INVOICE-CHARGE-{$charge->id}", $items[0]['reference_id']);
            $this->assertEquals(20000, $items[0]['unit_amount']);

            $this->assertEquals("INVOICE-CHARGE-{$charge->id}-MULTA", $items[1]['reference_id']);
            $this->assertEquals(400, $items[1]['unit_amount']);

            $this->assertEquals("INVOICE-CHARGE-{$charge->id}-JUROS", $items[2]['reference_id']);
            $this->assertEquals(100, $items[2]['unit_amount']);

            return true;
        });
    }

    /**
     * TESTE: Quitação de fatura vencida com saldo em conta debita o total corrigido e valida saldo.
     */
    public function test_settle_overdue_invoice_via_available_balance_debits_corrected_total()
    {
        $admin = $this->createAdminUser();
        // Saldo inicial de R$ 101,00
        $composer = $this->createComposerUser('101.00000000');

        $pastDueDate = now()->subDays(10)->toDateString();

        $invoice = $this->invoiceService->createInvoice([
            'total_amount' => '100.00',
            'description' => 'Serviço Vencido Saldo',
            'billing_moment' => 'future_date',
            'due_date' => $pastDueDate,
            'late_fee_rate' => 2.00,
            'daily_interest_rate' => 0.0333,
            'target_user_ids' => [$composer->id],
        ], $admin);

        $charge = $invoice->charges()->first();

        // 10 dias de atraso sobre R$ 100,00 -> Total Corrigido R$ 102,33.
        // Com saldo de R$ 101,00 deve falhar por saldo insuficiente
        $this->actingAs($composer);
        $failResponse = $this->postJson('/api/v3/pagamento/saldo', [
            'charge_ids' => [$charge->id],
        ]);

        $failResponse->assertStatus(422);
        $failResponse->assertJson(['success' => false]);
        $this->assertStringContainsString('Saldo disponível insuficiente', $failResponse->json('message'));
        $this->assertStringContainsString('102,33', $failResponse->json('message'));

        // Adiciona fundos para totalizar R$ 105,00
        $wallet = Wallet::where('user_id', $composer->id)->first();
        $wallet->available_balance = '105.00000000';
        $wallet->save();

        // Agora quita com saldo
        $successResponse = $this->postJson('/api/v3/pagamento/saldo', [
            'charge_ids' => [$charge->id],
        ]);

        $successResponse->assertOk();
        $successResponse->assertJson(['success' => true]);

        // Verifica baixa e saldo restante
        $wallet->refresh();
        $this->assertEquals(0, bccomp('2.67', $wallet->available_balance, 2));

        $charge->refresh();
        $this->assertEquals('paid', $charge->status);
        $this->assertTrue($charge->metadata['settled_with_overdue']);
        $this->assertEquals(10, $charge->metadata['days_overdue']);
        $this->assertEquals(2.0, $charge->metadata['late_fee_amount']);
        $this->assertEquals(0.33, $charge->metadata['daily_interest_amount']);
        $this->assertEquals(102.33, $charge->metadata['total_settled_amount']);
    }
}


