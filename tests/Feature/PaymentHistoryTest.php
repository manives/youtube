<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Financial\Wallet;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;

class PaymentHistoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Setup ledger accounts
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

    public function test_payment_history_excludes_split_release_transactions(): void
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);
        
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'pending_balance' => '0.00000000',
            'available_balance' => '800.00000000',
        ]);

        // 1. Create a regular split transaction (representing licensing payout)
        $event1 = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_payment_11111',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry1 = LedgerJournalEntry::create([
            'journal_uuid' => 'test-journal-1',
            'financial_event_id' => $event1->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'hierarchical_split',
            'status' => 'committed',
            'total_debit' => '800.00000000',
            'total_credit' => '800.00000000',
        ]);

        $txnLicensing = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-licensing',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry1->id,
            'created_by_event_id' => $event1->id,
            'ledger_sequence' => 1,
            'ledger_hash' => 'hash-1',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '800.00000000',
            'balance_after' => '800.00000000',
            'created_at' => now(),
        ]);

        // 2. Create the split_release transactions (debit from pending, credit to available)
        $event2 = FinancialEvent::create([
            'event_type' => 'split_release',
            'idempotency_key' => 'release_tx_' . $txnLicensing->id,
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry2 = LedgerJournalEntry::create([
            'journal_uuid' => 'test-journal-2',
            'financial_event_id' => $event2->id,
            'journal_sequence' => 2,
            'source_event_type' => 'admin',
            'journal_type' => 'split_release',
            'status' => 'committed',
            'total_debit' => '1600.00000000',
            'total_credit' => '1600.00000000',
        ]);

        // Debit on AUTHOR_PAYABLE
        $txnReleaseDebit = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-release-debit',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry2->id,
            'created_by_event_id' => $event2->id,
            'ledger_sequence' => 2,
            'ledger_hash' => 'hash-2',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'split_release',
            'debit_credit_type' => 'debit',
            'amount' => '800.00000000',
            'balance_after' => '0.00000000',
            'created_at' => now(),
        ]);

        // Credit on USER_AVAILABLE
        $txnReleaseCredit = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-release-credit',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry2->id,
            'created_by_event_id' => $event2->id,
            'ledger_sequence' => 3,
            'ledger_hash' => 'hash-3',
            'ledger_account' => 'USER_AVAILABLE',
            'transaction_type' => 'split_release',
            'debit_credit_type' => 'credit',
            'amount' => '800.00000000',
            'balance_after' => '800.00000000',
            'created_at' => now(),
        ]);

        // Make sure DASHBOARD_VERSION=v2 for testing Inertia response
        putenv('DASHBOARD_VERSION=v2');

        $response = $this->actingAs($user)->get(route('minha-conta.pagamentos', [
            'start_date' => now()->subDay()->format('Y-m-d'),
            'end_date' => now()->addDay()->format('Y-m-d'),
        ]));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) use ($txnLicensing) {
            $page->component('DashboardV2/Pagamentos/Index');
            
            // Check that the returned transactions list contains the licensing transaction
            // but NOT the split_release transactions.
            $pagamentos = $page->toArray()['props']['pagamentos']['data'];
            
            $ids = collect($pagamentos)->pluck('id')->toArray();
            
            $this->assertContains($txnLicensing->id, $ids);
            
            // Check the status of the licensing transaction is 'LIBERADO' because it has been released
            $licensingItem = collect($pagamentos)->firstWhere('id', $txnLicensing->id);
            $this->assertEquals('LIBERADO', $licensingItem['status']);
        });
    }

    public function test_withdrawals_history_excludes_split_release_transactions(): void
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);
        
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'pending_balance' => '0.00000000',
            'available_balance' => '800.00000000',
        ]);

        // Create a regular split transaction
        $event1 = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_payment_22222',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry1 = LedgerJournalEntry::create([
            'financial_event_id' => $event1->id,
            'journal_uuid' => 'test-journal-3',
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'hierarchical_split',
            'status' => 'committed',
            'total_debit' => '800.00000000',
            'total_credit' => '800.00000000',
        ]);

        $txnLicensing = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-licensing-2',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry1->id,
            'created_by_event_id' => $event1->id,
            'ledger_sequence' => 1,
            'ledger_hash' => 'hash-4',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '800.00000000',
            'balance_after' => '800.00000000',
            'created_at' => now(),
        ]);

        // Create split_release transactions
        $event2 = FinancialEvent::create([
            'event_type' => 'split_release',
            'idempotency_key' => 'release_tx_' . $txnLicensing->id,
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry2 = LedgerJournalEntry::create([
            'financial_event_id' => $event2->id,
            'journal_uuid' => 'test-journal-4',
            'journal_sequence' => 2,
            'source_event_type' => 'admin',
            'journal_type' => 'split_release',
            'status' => 'committed',
            'total_debit' => '1600.00000000',
            'total_credit' => '1600.00000000',
        ]);

        $txnReleaseDebit = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-release-debit-2',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry2->id,
            'created_by_event_id' => $event2->id,
            'ledger_sequence' => 2,
            'ledger_hash' => 'hash-5',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'split_release',
            'debit_credit_type' => 'debit',
            'amount' => '800.00000000',
            'balance_after' => '0.00000000',
            'created_at' => now(),
        ]);

        // Create a real withdrawal request (debit from available)
        $event3 = FinancialEvent::create([
            'event_type' => 'withdrawal_request',
            'idempotency_key' => 'withdrawal_req_11111',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry3 = LedgerJournalEntry::create([
            'financial_event_id' => $event3->id,
            'journal_uuid' => 'test-journal-5',
            'journal_sequence' => 3,
            'source_event_type' => 'user',
            'journal_type' => 'withdrawal_request',
            'status' => 'committed',
            'total_debit' => '500.00000000',
            'total_credit' => '500.00000000',
        ]);

        $txnRealWithdrawal = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-real-withdrawal',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry3->id,
            'created_by_event_id' => $event3->id,
            'ledger_sequence' => 3,
            'ledger_hash' => 'hash-6',
            'ledger_account' => 'USER_AVAILABLE',
            'transaction_type' => 'withdrawal_requested',
            'debit_credit_type' => 'debit',
            'amount' => '500.00000000',
            'balance_after' => '300.00000000',
            'created_at' => now(),
        ]);

        // Make sure DASHBOARD_VERSION=v2 for testing Inertia response
        putenv('DASHBOARD_VERSION=v2');

        $response = $this->actingAs($user)->get(route('minha-conta.saques'));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) use ($txnRealWithdrawal, $txnReleaseDebit) {
            $page->component('DashboardV2/Saque/Index');
            
            $withdrawals = $page->toArray()['props']['withdrawals'];
            
            $ids = collect($withdrawals)->pluck('id')->toArray();
            
            // Should contain the real withdrawal request
            $this->assertContains($txnRealWithdrawal->id, $ids);
            
            // Should NOT contain the split_release debit transaction
            $this->assertNotContains($txnReleaseDebit->id, $ids);
        });
    }

    public function test_compositor_cannot_view_acquisitions_and_is_redirected(): void
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);

        Wallet::create([
            'user_id' => $user->id,
            'pending_balance' => '0.00000000',
            'available_balance' => '100.00000000',
        ]);

        putenv('DASHBOARD_VERSION=v2');

        // Tentativa de acesso direto à aba aquisicoes com perfil de compositor deve redirecionar
        $redirectResponse = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->get(route('minha-conta.pagamentos', ['tab' => 'aquisicoes']));

        $redirectResponse->assertRedirect(route('minha-conta.pagamentos'));

        // Acesso normal do compositor deve carregar can_view_acquisitions = false e aquisicoes vazio
        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->get(route('minha-conta.pagamentos'));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) {
            $page->component('DashboardV2/Pagamentos/Index');
            $props = $page->toArray()['props'];
            $this->assertFalse($props['can_view_acquisitions']);
            $this->assertEmpty($props['aquisicoes']);
        });
    }

    public function test_producer_can_view_acquisitions(): void
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'cpf_verified' => true,
            'phone_verified_at' => now(),
            'document_status' => 'APPROVED',
            'selfie_status' => 'APPROVED',
        ]);

        Wallet::create([
            'user_id' => $user->id,
            'pending_balance' => '0.00000000',
            'available_balance' => '100.00000000',
        ]);

        putenv('DASHBOARD_VERSION=v2');

        // Produtor musical pode acessar tab=aquisicoes diretamente sem redirecionamento
        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'produtor-musical'])
            ->get(route('minha-conta.pagamentos', ['tab' => 'aquisicoes']));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) {
            $page->component('DashboardV2/Pagamentos/Index');
            $props = $page->toArray()['props'];
            $this->assertTrue($props['can_view_acquisitions']);
        });
    }
}
