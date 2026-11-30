<?php

namespace Tests\Feature;

use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\MusicTrack;
use App\Models\Payment;
use App\Models\Publisher;
use App\Models\PublisherLicenseSettlement;
use App\Models\PublisherMusicTrack;
use App\Models\Role;
use App\Models\User;
use App\Services\PublisherStatementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EditoraLicenciamentosFinancialTest extends TestCase
{
    use RefreshDatabase;

    protected User $editoraUser;
    protected User $composerNethone;
    protected User $composerFa;
    protected User $composerTony;
    protected User $buyerArtist;

    protected function setUp(): void
    {
        parent::setUp();

        DB::table('ledger_accounts')->delete();
        foreach ([
            ['code' => 'PLATFORM_REVENUE', 'name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit'],
            ['code' => 'USER_AVAILABLE', 'name' => 'User Available', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_PENDING', 'name' => 'User Pending', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_BLOCKED', 'name' => 'User Blocked', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'GATEWAY_CLEARING', 'name' => 'Gateway Clearing', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'AUTHOR_PAYABLE', 'name' => 'Authors Royalties Payable', 'type' => 'liability', 'nature' => 'credit'],
        ] as $acc) {
            DB::table('ledger_accounts')->insert(array_merge($acc, ['created_at' => now()]));
        }

        $editoraRole = Role::firstOrCreate(
            ['slug' => 'editora'],
            ['name' => 'Editora', 'description' => 'Perfil Editora', 'active' => true]
        );
        $compositorRole = Role::firstOrCreate(
            ['slug' => 'compositor'],
            ['name' => 'Compositor', 'description' => 'Perfil Compositor', 'active' => true]
        );

        $this->editoraUser = User::factory()->create([
            'name' => 'Editora Sonora',
            'email' => 'sonora@editora.test',
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);
        $this->editoraUser->roles()->attach($editoraRole->id);

        $this->composerNethone = User::factory()->create([
            'name' => 'Manoel Benedito de Carvalho Neto',
            'nome_artistico' => 'Néthone Carvalho',
            'email' => 'nethone@compositor.test',
            'withdrawal_retention_days' => 23,
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);
        $this->composerNethone->roles()->attach($compositorRole->id);

        $this->composerFa = User::factory()->create([
            'name' => 'Fa Mendes',
            'nome_artistico' => 'Fa Mendes',
            'email' => 'fa@compositor.test',
            'withdrawal_retention_days' => 23,
            'email_verified_at' => now(),
        ]);
        $this->composerFa->roles()->attach($compositorRole->id);

        $this->composerTony = User::factory()->create([
            'name' => 'Tony Neto',
            'nome_artistico' => 'Tony Neto',
            'email' => 'tony@compositor.test',
            'withdrawal_retention_days' => 23,
            'email_verified_at' => now(),
        ]);
        $this->composerTony->roles()->attach($compositorRole->id);

        $this->buyerArtist = User::factory()->create([
            'name' => 'PAGBANK TESTE',
            'email' => 'artista@comprador.test',
            'email_verified_at' => now(),
        ]);
    }

    private function createTravaDeSegurancaFixture(): array
    {
        $track = MusicTrack::create([
            'title' => 'Trava De Segurança',
            'uploaded_by' => $this->composerNethone->id,
            'status' => 'published',
            'is_active' => true,
            'composers' => [
                ['id' => $this->composerNethone->id, 'name' => 'Néthone Carvalho', 'share' => 33.34],
                ['id' => $this->composerFa->id, 'name' => 'Fa Mendes', 'share' => 33.33],
                ['id' => $this->composerTony->id, 'name' => 'Tony Neto', 'share' => 33.33],
            ],
        ]);

        $publisher = Publisher::create([
            'user_id' => $this->composerNethone->id,
            'publisher_user_id' => $this->editoraUser->id,
            'name' => 'Editora Sonora',
            'email' => $this->editoraUser->email,
            'default_share' => 20.00,
            'is_full_catalog' => false,
            'status' => 'accepted',
            'is_active' => true,
        ]);

        PublisherMusicTrack::create([
            'publisher_id' => $publisher->id,
            'music_track_id' => $track->id,
            'user_id' => $this->composerNethone->id,
            'publisher_share' => 20.00,
            'status' => 'accepted',
            'assigned_at' => now(),
        ]);

        $payment = Payment::create([
            'user_id' => $this->buyerArtist->id,
            'reference_id' => 'LIC-' . Str::upper(Str::random(6)),
            'order_id' => 'ORDE_TEST_1',
            'amount' => 1000.00,
            'payment_type' => 'pix',
            'status' => 'PAID',
            'paid_at' => now(),
            'customer_name' => 'PAGBANK TESTE',
            'customer_email' => 'artista@comprador.test',
        ]);

        $payment->licensedTracks()->attach($track->id, [
            'license_type' => 'standard',
            'price' => 1000.00,
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_payment_' . $payment->id,
            'correlation_id' => (string) Str::uuid(),
            'payload' => ['id' => $payment->id, 'order_id' => $payment->order_id, 'payment_type' => 'pix'],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $journal = LedgerJournalEntry::create([
            'journal_uuid' => (string) Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'hierarchical_split',
            'status' => 'committed',
            'total_debit' => '767.76000000',
            'total_credit' => '767.76000000',
        ]);

        $txns = [];
        $seq = 1;
        foreach ([$this->composerNethone, $this->composerFa, $this->composerTony] as $comp) {
            $wallet = Wallet::create([
                'user_id' => $comp->id,
                'pending_balance' => '255.92000000',
                'available_balance' => '0.00000000',
            ]);

            $txns[$comp->id] = WalletTransaction::create([
                'transaction_uuid' => (string) Str::uuid(),
                'wallet_id' => $wallet->id,
                'ledger_journal_entry_id' => $journal->id,
                'created_by_event_id' => $event->id,
                'ledger_sequence' => $seq++,
                'ledger_hash' => 'hash-' . $comp->id,
                'ledger_account' => 'AUTHOR_PAYABLE',
                'transaction_type' => 'sale_payout',
                'debit_credit_type' => 'credit',
                'amount' => '255.92000000',
                'balance_after' => '255.92000000',
                'created_at' => now(),
            ]);
        }

        return compact('track', 'publisher', 'payment', 'txns');
    }

    public function test_editora_calculates_share_over_linked_composer_authorial_payout_not_full_song(): void
    {
        $fixture = $this->createTravaDeSegurancaFixture();

        $this->actingAs($this->editoraUser)
            ->get(route('editora.licenciamentos.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Editora/Licenciamentos/Index')
                ->has('licenciamentos', 1)
                ->where('licenciamentos.0.music_title', 'Trava De Segurança')
                ->where('licenciamentos.0.composer_name', 'Néthone Carvalho')
                ->where('licenciamentos.0.author_share', 33.34)
                ->where('licenciamentos.0.license_gross_amount', 1000)
                ->where('licenciamentos.0.gross_amount', 255.92)
                ->where('licenciamentos.0.composer_amount', 204.74)
                ->where('licenciamentos.0.publisher_amount', 51.18)
                ->where('licenciamentos.0.financial_status', 'EM_PROCESSAMENTO')
                ->where('licenciamentos.0.can_settle', false)
                ->where('licenciamentos.0.is_settled', false)
                ->where('stats.total_bruto', 255.92)
                ->where('stats.total_compositor', 204.74)
                ->where('stats.total_editora', 51.18)
                ->where('stats.quitados_count', 0)
                ->where('stats.pendentes_count', 0)
                ->where('stats.em_processamento_count', 1)
            );

        /** @var PublisherStatementService $service */
        $service = app(PublisherStatementService::class);
        $statementData = $service->compileStatementData($fixture['publisher'], now()->subDay(), now()->addDay());

        $this->assertEquals(255.92, $statementData['total_gross_amount']);
        $this->assertEquals(51.18, $statementData['total_publisher_amount']);
        $this->assertEquals(204.74, $statementData['total_composer_amount']);
        $this->assertCount(1, $statementData['licenses']);
        $this->assertEquals(255.92, $statementData['licenses'][0]['price']);
        $this->assertEquals(51.18, $statementData['licenses'][0]['publisher_amount']);
        $this->assertEquals(204.74, $statementData['licenses'][0]['composer_amount']);
        $this->assertEquals('EM_PROCESSAMENTO', $statementData['licenses'][0]['financial_status']);
        $this->assertFalse($statementData['licenses'][0]['is_settled']);
    }

    public function test_cannot_settle_while_composer_transaction_is_in_processing_and_allows_after_release(): void
    {
        $fixture = $this->createTravaDeSegurancaFixture();
        $payment = $fixture['payment'];
        $track = $fixture['track'];
        $publisher = $fixture['publisher'];
        $nethoneTxn = $fixture['txns'][$this->composerNethone->id];

        // 1. Tentativa de quitar enquanto EM_PROCESSAMENTO deve ser bloqueada
        $response = $this->actingAs($this->editoraUser)->post('/escritorio-virtual/editora/licenciamentos/quitar', [
            'payment_id' => $payment->id,
            'music_track_id' => $track->id,
            'publisher_id' => $publisher->id,
            'publisher_share' => 20,
            'gross_amount' => 1000,
            'composer_amount' => 800,
            'publisher_amount' => 200,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('publisher_license_settlements', [
            'payment_id' => $payment->id,
            'status' => 'settled',
        ]);

        // Mesmo que exista registro espúrio no banco, enquanto EM_PROCESSAMENTO nunca deve exibir Quitado
        PublisherLicenseSettlement::create([
            'payment_id' => $payment->id,
            'music_track_id' => $track->id,
            'publisher_id' => $publisher->id,
            'publisher_user_id' => $this->editoraUser->id,
            'composer_user_id' => $this->composerNethone->id,
            'publisher_share' => 20.00,
            'gross_amount' => 1000.00,
            'composer_amount' => 800.00,
            'publisher_amount' => 200.00,
            'status' => 'settled',
            'settled_at' => now(),
        ]);

        putenv('DASHBOARD_VERSION=v2');

        $this->actingAs($this->composerNethone)
            ->get(route('minha-conta.pagamentos', [
                'start_date' => now()->subDay()->format('Y-m-d'),
                'end_date' => now()->addDay()->format('Y-m-d'),
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('pagamentos.data.0.status', 'EM_PROCESSAMENTO')
                ->where('pagamentos.data.0.is_publisher_settled', false)
                ->where('pagamentos.data.0.publisher_amount', 51.18)
                ->where('pagamentos.data.0.composer_amount_after_publisher', 204.74)
            );

        PublisherLicenseSettlement::query()->delete();

        // 2. Simula liberação financeira (split_release) na carteira do compositor
        FinancialEvent::create([
            'event_type' => 'split_release',
            'idempotency_key' => 'release_tx_' . $nethoneTxn->id,
            'correlation_id' => (string) Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        // Agora deve permitir quitar e persistir os valores autorais corretos calculados no servidor
        $settleResp = $this->actingAs($this->editoraUser)->post('/escritorio-virtual/editora/licenciamentos/quitar', [
            'payment_id' => $payment->id,
            'music_track_id' => $track->id,
            'publisher_id' => $publisher->id,
        ]);

        $settleResp->assertRedirect();
        $settleResp->assertSessionHas('success');

        $this->assertDatabaseHas('publisher_license_settlements', [
            'payment_id' => $payment->id,
            'music_track_id' => $track->id,
            'publisher_id' => $publisher->id,
            'status' => 'settled',
            'gross_amount' => 255.92,
            'composer_amount' => 204.74,
            'publisher_amount' => 51.18,
        ]);

        // E no extrato do compositor (já LIBERADO), o badge Quitado agora aparece legitimamente
        $this->actingAs($this->composerNethone)
            ->get(route('minha-conta.pagamentos', [
                'start_date' => now()->subDay()->format('Y-m-d'),
                'end_date' => now()->addDay()->format('Y-m-d'),
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('pagamentos.data.0.status', 'LIBERADO')
                ->where('pagamentos.data.0.is_publisher_settled', true)
            );
    }

    public function test_multiple_linked_coauthors_on_same_track_do_not_overwrite_each_other(): void
    {
        $fixture = $this->createTravaDeSegurancaFixture();
        $track = $fixture['track'];

        // Vincula também o segundo coautor (Fa Mendes) à mesma Editora com percentual distinto (30%)
        $pubFa = Publisher::create([
            'user_id' => $this->composerFa->id,
            'publisher_user_id' => $this->editoraUser->id,
            'name' => 'Editora Sonora',
            'email' => $this->editoraUser->email,
            'default_share' => 30.00,
            'is_full_catalog' => true,
            'status' => 'accepted',
            'is_active' => true,
        ]);

        $this->actingAs($this->editoraUser)
            ->get(route('editora.licenciamentos.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('licenciamentos', 2)
                ->where('stats.total_bruto', 511.84)
                ->where('stats.total_editora', round(51.18 + round(255.92 * 0.30, 2), 2))
            );
    }
}
